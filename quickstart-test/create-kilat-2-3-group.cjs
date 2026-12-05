// Kilat Market — markets 2 & 3 + football group (Inter vs Genoa), devnet.
// HTTP-only (same pattern as create-kilat-market.cjs): sendRawTransaction +
// polling getSignatureStatuses over HTTPS. NO websocket — wss devnet in this
// VM is broken and SDK send.* / sendIxs timeout even when txs land.
// Devnet only. Requires ~0.2 SOL + ~170 mUSDC. DO NOT run on mainnet.
//
// Market 2: "Will SOL rise in the next hour?" — binary, 3600s, 50 mUSDC, buy YES 5.
// Market 3: "Will BTC close above $61,000 tomorrow?" — binary, ends
//   2026-12-01 00:00 UTC (= 07:00 WIB 1 Des, the Nov-30 UTC daily close),
//   50 mUSDC, buy YES 5. Strike $61,000 = nearest round $1k above the
//   verified BTC price ~$60,091 (Finnhub/Binance BTC/USDT, 30 Nov 05:58 UTC).
// Group 1: "Inter vs Genoa — Coppa Italia" — 3 legs (Inter win / Draw /
//   Genoa win), 20 mUSDC per leg, ends 2026-12-01 22:00 UTC (= 05:00 WIB
//   2 Des, ~2h after the 20:00 UTC kickoff on 1 Dec, verified by
//   OneFootball + FBref + Sky Sports). Each leg seeds at 3333 bps (1/3).
//
// Usage: node create-kilat-2-3-group.cjs
// Output: kilat-market-2.json, kilat-market-3.json, kilat-group-1.json
//   (market/group IDs, PDAs, signatures — no secret keys).
const fs = require("fs");
const {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  ComputeBudgetProgram,
  LAMPORTS_PER_SOL,
} = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const {
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
} = require("@solana/spl-token");
const { PmAmmClient } = require("@pm-amm/sdk");
const { i80f48ToNumber, priceFromReserves, estimateSwapOutput } = require("@pm-amm/sdk/math");

const RPC = process.env.RPC_URL || "https://api.devnet.solana.com";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const PROTOCOL_DAO = new PublicKey("4qXyczAr5DuBVaHUwmZT5Xt6hgQ6RwqBYcFGtrv8QEph");
const WALLET_FILE = "./devnet-wallet.json";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sendAndConfirmHttp(conn, ixs, signers) {
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("finalized");
  const tx = new Transaction({ blockhash, lastValidBlockHeight, feePayer: signers[0].publicKey });
  tx.add(...ixs);
  tx.sign(...signers);
  const sig = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: false });
  const start = Date.now();
  while (Date.now() - start < 90000) {
    const st = await conn.getSignatureStatuses([sig], { searchTransactionHistory: true });
    const v = st.value[0];
    if (v && v.confirmationStatus === "finalized") {
      if (v.err) throw new Error("tx failed on-chain: " + JSON.stringify(v.err));
      return sig;
    }
    await sleep(3000);
  }
  throw new Error("timeout waiting for finalization of " + sig + " (check explorer; it may have landed)");
}

function marketState(m) {
  const now = Math.floor(Date.now() / 1000);
  const endTs = m.endTs.toNumber();
  const lZero = i80f48ToNumber(m.lZero);
  const lEff = lZero * Math.sqrt(Math.max(endTs - now, 1));
  const lLast = lZero * Math.sqrt(Math.max(endTs - m.lastAccrualTs.toNumber(), 1));
  const x = i80f48ToNumber(m.reserveYes) * (lEff / lLast);
  const y = i80f48ToNumber(m.reserveNo) * (lEff / lLast);
  return { x, y, lEff, price: priceFromReserves(x, y, lEff) };
}

async function createBinary(client, conn, kp, usdcAta, { name, endTs, depositUsdc, buyYesUsdc, outFile }) {
  const marketId = Math.floor(Math.random() * 2 ** 48);
  const market = client.marketPda(marketId);
  console.log(`\n--- ${name}\nmarketId ${marketId} | PDA ${market.toBase58()} | endTs ${endTs} (${new Date(endTs * 1000).toISOString()})`);

  const createIxs = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
    await client.ix.initializeMarket({
      authority: kp.publicKey,
      marketId,
      endTs,
      name,
      initialPriceBps: 5000,
      collateralMint: USDC_MINT,
    }),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
    await client.ix.depositLiquidity({
      signer: kp.publicKey,
      market,
      amount: depositUsdc * 1_000_000,
      collateralMint: USDC_MINT,
    }),
  ];
  const createSig = await sendAndConfirmHttp(conn, createIxs, [kp]);
  console.log("create sig", createSig);

  let m = await client.fetchMarket(market);
  if (!m) throw new Error("fetchMarket returned null right after create for " + market.toBase58());
  const before = marketState(m);
  console.log(`YES price at seed: ${(before.price * 100).toFixed(2)}%`);

  // Buy YES (ix.swap needs BOTH YES and NO ATAs pre-created)
  const yesMint = client.yesMint(market);
  const noMint = client.noMint(market);
  const yesAta = getAssociatedTokenAddressSync(yesMint, kp.publicKey);
  const noAta = getAssociatedTokenAddressSync(noMint, kp.publicKey);
  const daoAta = getAssociatedTokenAddressSync(USDC_MINT, PROTOCOL_DAO, true);
  const amountIn = buyYesUsdc * 1_000_000;
  const { output } = estimateSwapOutput(before.x, before.y, before.lEff, amountIn * 0.98, "yes");
  const minOut = Math.floor(output * 0.99);
  const swapIxs = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, yesAta, kp.publicKey, yesMint),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, noAta, kp.publicKey, noMint),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, daoAta, PROTOCOL_DAO, USDC_MINT),
    await client.ix.swap({
      signer: kp.publicKey,
      market,
      direction: "usdcToYes",
      amountIn,
      minOutput: minOut,
      creatorAuthority: kp.publicKey,
      collateralMint: USDC_MINT,
    }),
  ];
  const swapSig = await sendAndConfirmHttp(conn, swapIxs, [kp]);
  console.log("swap sig", swapSig);

  await sleep(1000);
  m = await client.fetchMarket(market);
  const yesBal = await conn.getTokenAccountBalance(yesAta);
  console.log(
    `bought ${yesBal.value.uiAmountString} YES for ${buyYesUsdc} mUSDC -> YES now ${(marketState(m).price * 100).toFixed(2)}%`,
  );
  console.log(`open it: https://pm-amm-devnet.vercel.app/market/${marketId}`);
  console.log(`explorer: https://solscan.io/account/${market.toBase58()}?cluster=devnet`);

  const rec = {
    marketId, marketPda: market.toBase58(), createSig, swapSig, name,
    endTs, endTsIso: new Date(endTs * 1000).toISOString(),
    durationSecs: endTs - Math.floor(Date.now() / 1000),
    initialPriceBps: 5000, depositUsdc, yesBoughtUsdc: buyYesUsdc,
    yesBought: yesBal.value.uiAmountString, createdAt: new Date().toISOString(),
  };
  fs.writeFileSync(outFile, JSON.stringify(rec, null, 2));
  console.log("saved", outFile);
  return rec;
}

async function createGroup(client, conn, kp, usdcAta, { name, legNames, endTs, budgetPerLegUsdc, outFile }) {
  const legCount = legNames.length;
  const groupId = Math.floor(Math.random() * 2 ** 48);
  const group = client.groupPda(groupId);
  console.log(`\n--- GROUP ${name}\ngroupId ${groupId} | PDA ${group.toBase58()} | endTs ${endTs} (${new Date(endTs * 1000).toISOString()}) | legs ${legCount}`);

  const groupIxs = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 }),
    await client.ix.initializeGroupMarket({ authority: kp.publicKey, groupId, endTs, name, legCount }),
  ];
  const groupSig = await sendAndConfirmHttp(conn, groupIxs, [kp]);
  console.log("group create sig", groupSig);

  const legBps = Math.floor(10000 / legCount);
  const legs = [];
  for (let i = 0; i < legCount; i++) {
    const marketId = Math.floor(Math.random() * 2 ** 48);
    const market = client.marketPda(marketId);
    const legName = legNames[i].slice(0, 60);
    console.log(`leg ${i} "${legName}" marketId ${marketId} | PDA ${market.toBase58()}`);
    const legIxs = [
      ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
      await client.ix.initializeMarket({
        authority: kp.publicKey, marketId, endTs, name: legName,
        initialPriceBps: legBps, collateralMint: USDC_MINT,
      }),
      await client.ix.depositLiquidity({
        signer: kp.publicKey, market, amount: budgetPerLegUsdc * 1_000_000, collateralMint: USDC_MINT,
      }),
      await client.ix.attachLegToGroup({ authority: kp.publicKey, group, market, legIndex: i }),
    ];
    const legSig = await sendAndConfirmHttp(conn, legIxs, [kp]);
    console.log(`leg ${i} sig`, legSig);
    const m = await client.fetchMarket(market);
    if (!m) throw new Error("fetchMarket returned null right after create for leg " + i);
    legs.push({ legIndex: i, legName, marketId, marketPda: market.toBase58(), sig: legSig });
  }

  const g = await client.fetchGroup(group);
  if (!g) throw new Error("fetchGroup returned null right after create for " + group.toBase58());
  console.log(`group verified on-chain: ${group.toBase58()} | legs ${legs.length}`);
  console.log(`explorer: https://solscan.io/account/${group.toBase58()}?cluster=devnet`);

  const rec = {
    groupId, groupPda: group.toBase58(), groupSig, name, legNames,
    endTs, endTsIso: new Date(endTs * 1000).toISOString(),
    budgetPerLegUsdc, legs, createdAt: new Date().toISOString(),
  };
  fs.writeFileSync(outFile, JSON.stringify(rec, null, 2));
  console.log("saved", outFile);
  return rec;
}

async function main() {
  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  const sol = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  console.log("wallet", kp.publicKey.toBase58(), "| SOL", sol.toFixed(4));
  if (sol < 0.2) throw new Error(`need >= 0.2 devnet SOL for 8 txs, have ${sol}`);
  const usdcAta = getAssociatedTokenAddressSync(USDC_MINT, kp.publicKey);
  const usdcBal = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  console.log("mUSDC", usdcBal);
  if (usdcBal < 200) throw new Error(`need >= 200 mUSDC (110 markets + 60 group + buffer), have ${usdcBal}`);

  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);

  const now = Math.floor(Date.now() / 1000);

  // Market 2 — SOL 1 jam
  await createBinary(client, conn, kp, usdcAta, {
    name: "Will SOL rise in the next hour?",
    endTs: now + 3600, depositUsdc: 50, buyYesUsdc: 5, outFile: "./kilat-market-2.json",
  });

  // Market 3 — BTC close above $61,000, ends 2026-12-01 00:00 UTC (07:00 WIB 1 Des)
  const btcEnd = Math.floor(Date.UTC(2026, 11, 1, 0, 0, 0) / 1000);
  await createBinary(client, conn, kp, usdcAta, {
    name: "Will BTC close above $61,000 tomorrow?",
    endTs: btcEnd, depositUsdc: 50, buyYesUsdc: 5, outFile: "./kilat-market-3.json",
  });

  // Group 1 — Inter vs Genoa, Coppa Italia, kickoff 1 Des 20:00 UTC;
  // market ends 22:00 UTC 1 Des (05:00 WIB 2 Des), ~2h after kickoff.
  const groupEnd = Math.floor(Date.UTC(2026, 11, 1, 22, 0, 0) / 1000);
  await createGroup(client, conn, kp, usdcAta, {
    name: "Inter vs Genoa — Coppa Italia",
    legNames: ["Inter win", "Draw", "Genoa win"],
    endTs: groupEnd, budgetPerLegUsdc: 20, outFile: "./kilat-group-1.json",
  });

  const solAfter = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcAfter = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  console.log(`\nDONE. Builder balance now: SOL ${solAfter.toFixed(4)} | mUSDC ${usdcAfter}`);
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
