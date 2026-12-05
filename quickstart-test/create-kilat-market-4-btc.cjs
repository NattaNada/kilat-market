// Kilat Market — create the first flagship market on devnet, HTTP-only.
//
// WHY THIS FILE EXISTS INSTEAD OF client.send.createMarket:
//   * client.send.* -> provider.sendAndConfirm -> websocket confirmation.
//     In this VM the devnet websocket (wss://api.devnet.solana.com) fails TLS
//     ("ws error: write EPROTO ... wrong version number"), so sendAndConfirm
//     throws TransactionExpiredTimeoutError even when the tx LANDS on-chain.
//     The stock quickstart died exactly this way at the faucet step.
//   * This script therefore uses client.ix.* builders + sendRawTransaction
//     and polls getSignatureStatuses over plain HTTPS. No websocket anywhere.
//   * Market ID is generated here (random 48-bit, same as the SDK's
//     randomU48) so the PDA is known BEFORE sending — if anything times out
//     we can still verify/recover on-chain by PDA.
//
// Market: "Will BTC rise in the next hour?" — binary, 3600s, seeded 50%,
// 50 mUSDC liquidity, then buy 5 mUSDC of YES (same as quickstart).
// Devnet only. Requires ~0.05 SOL for fees/rent. DO NOT run on mainnet.
//
// Usage: node create-kilat-market.cjs
// Output: prints marketId, market PDA, tx signatures, YES balance, and
// writes kilat-market-1.json (no secret keys) for the frontend.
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
const OUT_FILE = "./kilat-market-4.json";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- HTTP-only send + confirm (no websocket) -------------------------------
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

async function main() {
  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  const sol = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  console.log("wallet", kp.publicKey.toBase58(), "| SOL", sol.toFixed(3));
  if (sol < 0.05) {
    throw new Error(
      `need >= 0.05 devnet SOL to create a market, have ${sol}. ` +
        `Get some at https://faucet.solana.com (paste the pubkey above) and re-run.`,
    );
  }
  const usdcAta = getAssociatedTokenAddressSync(USDC_MINT, kp.publicKey);
  const usdcBal = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  console.log("mUSDC", usdcBal);
  if (usdcBal < 55) throw new Error(`need >= 55 mUSDC (50 liquidity + 5 buy), have ${usdcBal}`);

  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);

  const marketId = Math.floor(Math.random() * 2 ** 48);
  const market = client.marketPda(marketId);
  console.log("marketId", marketId, "| PDA", market.toBase58());

  // 1) create market + seed 50 mUSDC liquidity
  const createIxs = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
    await client.ix.initializeMarket({
      authority: kp.publicKey,
      marketId,
      endTs: Math.floor(Date.now() / 1000) + 3600,
      name: "Will BTC rise in the next hour?",
      initialPriceBps: 5000,
      collateralMint: USDC_MINT,
    }),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
    await client.ix.depositLiquidity({
      signer: kp.publicKey,
      market,
      amount: 50_000_000, // raw 6dp; ix.* builders always take raw units
      collateralMint: USDC_MINT,
    }),
  ];
  const createSig = await sendAndConfirmHttp(conn, createIxs, [kp]);
  console.log("create sig", createSig);

  let m = await client.fetchMarket(market);
  const before = marketState(m);
  console.log(`YES price at seed: ${(before.price * 100).toFixed(2)}%`);

  // 2) buy YES with 5 mUSDC (ix.swap needs BOTH YES and NO ATAs pre-created)
  const yesMint = client.yesMint(market);
  const noMint = client.noMint(market);
  const yesAta = getAssociatedTokenAddressSync(yesMint, kp.publicKey);
  const noAta = getAssociatedTokenAddressSync(noMint, kp.publicKey);
  const daoAta = getAssociatedTokenAddressSync(USDC_MINT, PROTOCOL_DAO, true);
  const amountIn = 5_000_000;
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
    `bought ${yesBal.value.uiAmountString} YES for 5 mUSDC -> YES now ${(marketState(m).price * 100).toFixed(2)}%`,
  );
  console.log(`open it: https://pm-amm-devnet.vercel.app/market/${marketId}`);
  console.log(`explorer: https://solscan.io/account/${market.toBase58()}?cluster=devnet`);
  console.log("you are this market's authority: resolve after it ends with client.send.resolveMarket(market, 'yes' | 'no')");

  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify(
      { marketId, marketPda: market.toBase58(), createSig, swapSig, name: "Will BTC rise in the next hour?", durationSecs: 3600, initialPriceBps: 5000, depositUsdc: 50, yesBoughtUsdc: 5, createdAt: new Date().toISOString() },
      null,
      2,
    ),
  );
  console.log("saved", OUT_FILE);
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
