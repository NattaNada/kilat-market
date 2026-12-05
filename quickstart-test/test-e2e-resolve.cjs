// Kilat Market — E2E TEST, fase B: resolve + redeemPair + claimWinnings (HTTP-only).
// Devnet only. HANYA untuk market TEST di kilat-test-e2e.json.
// JANGAN resolve M1/M2/M3/G1 dari script ini.
//
// Penentuan pemenang (aturan RESOLVER.md §3-§4, 2 sumber):
//   - Script ini mengambil harga CoinGecko live (sumber 1).
//   - Agen menjalankan script ini dengan --side yes|no SETELAH memeriksa
//     sumber ke-2 (Finnhub/Binance via browser.search) dan memastikan
//     kedua sumber SEPAKAT soal arah. Kalau tidak sepakat -> jangan jalankan,
//     market dibiarkan unresolved dan dicatat.
//   - Aturan: YES menang jika harga BTC pada endTs > harga saat create
//     (ref di JSON). Seri = NO.
// Urutan settlement (optimal, karena claimWinnings membakar SEMUA token):
//   1. redeemPair(min(YES,NO)) — pasangan 1:1 jadi mUSDC.
//   2. claimWinnings — sisa token pemenang -> 1 mUSDC/token.
// Usage: node test-e2e-resolve.cjs --side yes|no
// Output: update kilat-test-e2e.json (resolve + claim), print semua sig.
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

const RPC = process.env.RPC_URL || "https://api.devnet.solana.com";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
const WALLET_FILE = "./devnet-wallet.json";
const IN_FILE = "./kilat-test-e2e.json";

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

async function tokenBalRaw(conn, ata) {
  try {
    const b = await conn.getTokenAccountBalance(ata);
    return { raw: BigInt(b.value.amount), ui: Number(b.value.uiAmount) };
  } catch { return { raw: 0n, ui: 0 }; }
}

async function main() {
  const sideArg = process.argv.find((a) => a.startsWith("--side="));
  if (!sideArg || !["--side=yes", "--side=no"].includes(sideArg)) {
    throw new Error("usage: node test-e2e-resolve.cjs --side=yes|no  (side ditentukan agen dari 2 sumber, lihat header)");
  }
  const side = sideArg.split("=")[1];

  const rec = JSON.parse(fs.readFileSync(IN_FILE, "utf8"));
  const market = new PublicKey(rec.marketPda);
  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);
  const usdcAta = getAssociatedTokenAddressSync(USDC_MINT, kp.publicKey);
  const yesMint = client.yesMint(market);
  const noMint = client.noMint(market);
  const yesAta = getAssociatedTokenAddressSync(yesMint, kp.publicKey);
  const noAta = getAssociatedTokenAddressSync(noMint, kp.publicKey);

  const nowSec = Math.floor(Date.now() / 1000);
  console.log("now", new Date(nowSec * 1000).toISOString(), "| endTs", rec.endTsIso);
  if (nowSec <= rec.endTs) throw new Error(`market belum berakhir (endTs ${rec.endTsIso}); tunggu dulu, JANGAN resolve prematur.`);

  const m = await client.fetchMarket(market);
  if (!m) throw new Error("fetchMarket null for " + market.toBase58());
  console.log("winningSide sebelum resolve:", m.winningSide, "(0 = belum di-resolve)");
  if (Number(m.winningSide) !== 0) throw new Error("market SUDAH di-resolve (winningSide " + m.winningSide + "); jangan resolve dua kali.");

  // Sumber 1 (live, di dalam script): CoinGecko.
  const cg = await fetchJson("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd");
  const cgEnd = cg.bitcoin.usd;
  const refCg = rec.refPrice.coingeckoUsd;
  const cgSays = cgEnd > refCg ? "yes" : "no";
  console.log(`CoinGecko BTC: create $${refCg} -> end $${cgEnd} => CoinGecko bilang ${cgSays.toUpperCase()}`);
  console.log(`Finnhub/Binance create: $${rec.refPrice.finnhubBinanceUsdt} @ ${rec.refPrice.finnhubAt} (sumber 2 dicek agen via browser.search sebelum run)`);
  if (cgSays !== side) {
    throw new Error(`MISMATCH: --side=${side} tapi CoinGecko bilang ${cgSays}. BERHENTI — jangan resolve, periksa sumber ke-2 dulu.`);
  }
  console.log(`Resolve diputuskan: ${side.toUpperCase()} (CoinGecko setuju; sumber 2 sudah dicek agen sebelum menjalankan script ini)`);

  const solBefore = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcBefore = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  const yesBefore = await tokenBalRaw(conn, yesAta);
  const noBefore = await tokenBalRaw(conn, noAta);
  console.log(`Saldo sebelum resolve: SOL ${solBefore.toFixed(4)} | mUSDC ${usdcBefore} | YES ${yesBefore.ui} | NO ${noBefore.ui}`);

  // 1) resolve
  let resolveIx;
  try {
    resolveIx = await client.ix.resolveMarket({ signer: kp.publicKey, market, side });
  } catch (e) {
    console.log("ix.resolveMarket({signer,market,side}) gagal, coba bentuk alternatif:", e.message);
    resolveIx = await client.ix.resolveMarket({ authority: kp.publicKey, market, side });
  }
  const resolveSig = await sendAndConfirmHttp(conn, [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }),
    resolveIx,
  ], [kp]);
  console.log("resolve sig", resolveSig);
  await sleep(1000);
  const m2 = await client.fetchMarket(market);
  const expectedSide = side === "yes" ? 1 : 2;
  console.log("winningSide sesudah resolve:", m2.winningSide, "(harapkan", expectedSide + ")");
  if (Number(m2.winningSide) !== expectedSide) throw new Error("winningSide tidak sesuai: " + m2.winningSide);

  // 2) redeemPair(min YES, NO) dulu — claimWinnings membakar semua token.
  const pairRaw = yesBefore.raw < noBefore.raw ? yesBefore.raw : noBefore.raw;
  let redeemSig = null;
  if (pairRaw > 0n) {
    const redeemIx = await client.ix.redeemPair({
      signer: kp.publicKey, market, amount: Number(pairRaw), collateralMint: USDC_MINT,
    });
    redeemSig = await sendAndConfirmHttp(conn, [
      ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }),
      createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
      redeemIx,
    ], [kp]);
    console.log(`redeemPair sig ${redeemSig} (pair ${Number(pairRaw) / 1e6} mUSDC)`);
  } else {
    console.log("redeemPair dilewati: tidak ada pasangan YES+NO");
  }

  // 3) claimWinnings (sisa token pemenang -> 1 mUSDC/token)
  let claimIx;
  try {
    claimIx = await client.ix.claimWinnings({ signer: kp.publicKey, market, collateralMint: USDC_MINT });
  } catch (e) {
    console.log("ix.claimWinnings tanpa amount gagal, coba dengan amount 1:", e.message);
    claimIx = await client.ix.claimWinnings({ signer: kp.publicKey, market, amount: 1, collateralMint: USDC_MINT });
  }
  const claimSig = await sendAndConfirmHttp(conn, [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }),
    createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
    claimIx,
  ], [kp]);
  console.log("claimWinnings sig", claimSig);

  await sleep(1000);
  const solAfter = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcAfter = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  const yesAfter = await tokenBalRaw(conn, yesAta);
  const noAfter = await tokenBalRaw(conn, noAta);
  console.log(`DONE fase B. SOL ${solBefore.toFixed(4)} -> ${solAfter.toFixed(4)} | mUSDC ${usdcBefore} -> ${usdcAfter} (delta ${(usdcAfter - usdcBefore).toFixed(6)}) | YES ${yesBefore.ui} -> ${yesAfter.ui} | NO ${noBefore.ui} -> ${noAfter.ui}`);
  console.log(`explorer market: https://solscan.io/account/${market.toBase58()}?cluster=devnet`);

  rec.resolve = {
    side, resolveSig, redeemSig, claimSig,
    priceAtEnd: { coingeckoUsd: cgEnd, finnhubCheckedByAgent: true },
    balances: { solBefore, solAfter, musdcBefore: usdcBefore, musdcAfter: usdcAfter, yesBefore: yesBefore.ui, yesAfter: yesAfter.ui, noBefore: noBefore.ui, noAfter: noAfter.ui },
    resolvedAt: new Date().toISOString(),
  };
  fs.writeFileSync(IN_FILE, JSON.stringify(rec, null, 2));
  console.log("updated", IN_FILE);
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
