// Kilat Market — E2E TEST, fase A: create + trade (HTTP-only).
// Devnet only. Market TEST 360 detik, deposit 10 mUSDC, seed 50%.
// CATATAN DURASI: 300 detik (minimum on-chain, "5 min ≤ d ≤ 30 days")
// GAGAL di percobaan pertama — InvalidDuration 6012. Penyebab: program
// memvalidasi SISA durasi saat eksekusi, dan ~15-20 detik habis untuk
// membangun ix + blockhash + simulasi, sehingga sisa < 300 detik saat
// divalidasi. 360 detik adalah siklus terpendek yang benar-benar jalan;
// endTs dihitung sedekat mungkin dengan pengiriman tx.
// Win rule (dicatat di JSON saat create): YES menang jika harga BTC/USDT
// (Binance spot via Finnhub, dikuatkan CoinGecko USD) pada endTs LEBIH
// TINGGI dari harga saat create. Seri = NO.
// JANGAN resolve M1/M2/M3/G1 dari script ini — hanya market TEST ini.
// Usage: node test-e2e-create.cjs
// Output: kilat-test-e2e.json (no secret keys)
const fs = require("fs");
const https = require("https");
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
const OUT_FILE = "./kilat-test-e2e.json";
const NAME = "TEST — Kilat e2e 5 menit — YES wins?";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { "user-agent": "kilat-e2e-test" } }, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => {
        try { resolve(JSON.parse(d)); } catch (e) { reject(new Error("bad json from " + url + ": " + d.slice(0, 200))); }
      });
    }).on("error", reject);
  });
}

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
  throw new Error("timeout waiting for finalization of " + sig);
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

async function buySide(client, conn, kp, usdcAta, market, side, amountUsdc) {
  const m = await client.fetchMarket(market);
  const st = marketState(m);
  const yesMint = client.yesMint(market);
  const noMint = client.noMint(market);
  const yesAta = getAssociatedTokenAddressSync(yesMint, kp.publicKey);
  const noAta = getAssociatedTokenAddressSync(noMint, kp.publicKey);
  const daoAta = getAssociatedTokenAddressSync(USDC_MINT, PROTOCOL_DAO, true);
  const amountIn = amountUsdc * 1_000_000;
  const direction = side === "yes" ? "usdcToYes" : "usdcToNo";
  const { output } = estimateSwapOutput(st.x, st.y, st.lEff, amountIn * 0.98, side);
  const minOut = Math.floor(output * 0.99);
  const ixs = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, yesAta, kp.publicKey, yesMint),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, noAta, kp.publicKey, noMint),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, daoAta, PROTOCOL_DAO, USDC_MINT),
    await client.ix.swap({
      signer: kp.publicKey, market, direction, amountIn, minOutput: minOut,
      creatorAuthority: kp.publicKey, collateralMint: USDC_MINT,
    }),
  ];
  const sig = await sendAndConfirmHttp(conn, ixs, [kp]);
  await sleep(1000);
  const m2 = await client.fetchMarket(market);
  const yesBal = Number((await conn.getTokenAccountBalance(yesAta)).value.uiAmount);
  const noBal = Number((await conn.getTokenAccountBalance(noAta)).value.uiAmount);
  console.log(`bought ${side.toUpperCase()} ${amountUsdc} mUSDC sig ${sig} -> YES bal ${yesBal}, NO bal ${noBal}, YES price ${(marketState(m2).price * 100).toFixed(2)}%`);
  return { sig, yesBal, noBal, yesPricePct: marketState(m2).price * 100 };
}

async function main() {
  const nameBytes = Buffer.byteLength(NAME, "utf8");
  console.log("name bytes:", nameBytes);
  if (nameBytes > 64) throw new Error("name too long: " + nameBytes + " bytes");

  // Harga referensi saat create — 2 sumber.
  let cgPrice = null;
  try {
    const cg = await fetchJson("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd");
    cgPrice = cg.bitcoin.usd;
  } catch (e) { console.log("CoinGecko fetch failed (will use Finnhub only):", e.message); }
  // Finnhub/Binance via browser.search sesaat sebelum run: $60,078.16 USDT, 2026-11-30 06:07:28 UTC.
  const finnhubPrice = 60078.16;
  const finnhubAt = "2026-11-30T06:07:28Z";
  console.log("BTC ref: CoinGecko USD", cgPrice, "| Finnhub/Binance USDT", finnhubPrice, "@", finnhubAt);

  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  const solBefore = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcAta = getAssociatedTokenAddressSync(USDC_MINT, kp.publicKey);
  const usdcBefore = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  console.log("wallet", kp.publicKey.toBase58(), "| SOL before", solBefore.toFixed(4), "| mUSDC before", usdcBefore);
  if (solBefore < 0.1) throw new Error("need >= 0.1 SOL, have " + solBefore);
  if (usdcBefore < 15) throw new Error("need >= 15 mUSDC (10 deposit + 2 + 2 + buffer), have " + usdcBefore);

  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);

  const marketId = Math.floor(Math.random() * 2 ** 48);
  const market = client.marketPda(marketId);
  // endTs dihitung DI SINI (bukan di awal main) supaya sisa durasi saat
  // eksekusi masih >= 300 detik. Durasi 360 detik, bukan 300 — lihat catatan di atas.
  const createdAtSec = Math.floor(Date.now() / 1000);
  const endTs = createdAtSec + 360;
  console.log("marketId", marketId, "| PDA", market.toBase58(), "| endTs", endTs, new Date(endTs * 1000).toISOString());

  const createIxs = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
    await client.ix.initializeMarket({
      authority: kp.publicKey, marketId, endTs, name: NAME,
      initialPriceBps: 5000, collateralMint: USDC_MINT,
    }),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
    await client.ix.depositLiquidity({
      signer: kp.publicKey, market, amount: 10_000_000, collateralMint: USDC_MINT,
    }),
  ];
  const createSig = await sendAndConfirmHttp(conn, createIxs, [kp]);
  console.log("create sig", createSig);
  let m = await client.fetchMarket(market);
  console.log(`YES price at seed: ${(marketState(m).price * 100).toFixed(2)}% | winningSide ${m.winningSide}`);

  const buyYes = await buySide(client, conn, kp, usdcAta, market, "yes", 2);
  const buyNo = await buySide(client, conn, kp, usdcAta, market, "no", 2);

  const solAfter = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcAfter = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  m = await client.fetchMarket(market);
  console.log(`DONE fase A. SOL ${solBefore.toFixed(4)} -> ${solAfter.toFixed(4)} | mUSDC ${usdcBefore} -> ${usdcAfter} | YES ${buyNo.yesBal} | NO ${buyNo.noBal} | YES price ${(marketState(m).price * 100).toFixed(2)}%`);
  console.log(`market ends ${new Date(endTs * 1000).toISOString()} — resolve HANYA setelah itu, via test-e2e-resolve.cjs`);

  fs.writeFileSync(OUT_FILE, JSON.stringify({
    marketId, marketPda: market.toBase58(), name: NAME, createSig,
    buyYesSig: buyYes.sig, buyNoSig: buyNo.sig,
    endTs, endTsIso: new Date(endTs * 1000).toISOString(), createdAt: new Date(createdAtSec * 1000).toISOString(),
    durationSecs: 360, durationNote: "300s minimum gagal InvalidDuration 6012 (sisa durasi saat eksekusi <300s karena lag build ix); 360s = siklus terpendek yang jalan.", initialPriceBps: 5000, depositUsdc: 10,
    yesBoughtUsdc: 2, noBoughtUsdc: 2, yesBalance: buyNo.yesBal, noBalance: buyNo.noBal,
    winRule: "YES wins if BTC/USDT (Binance spot via Finnhub, cross-checked CoinGecko USD) at endTs > price at create. Tie = NO.",
    refPrice: { coingeckoUsd: cgPrice, finnhubBinanceUsdt: finnhubPrice, finnhubAt, createdAtIso: new Date(createdAtSec * 1000).toISOString() },
    balances: { solBefore, solAfter, musdcBefore: usdcBefore, musdcAfter: usdcAfter },
  }, null, 2));
  console.log("saved", OUT_FILE);
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
