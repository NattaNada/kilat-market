// Kilat Market — resolve satu market nyata M1/M2/M3 (HTTP-only).
// Devnet only. Verifikasi 2 sumber SUDAH dilakukan agen SEBELUM menjalankan
// script ini dan dicatat di RESOLUTION_LOG.md — script ini TIDAK menilai
// harga, hanya mengeksekusi --side yang diberikan.
// Pola tx disalin dari test-e2e-resolve.cjs (terbukti PASS 30 Nov):
//   client.ix.* + sendRawTransaction + polling getSignatureStatuses.
//   JANGAN pakai SDK flows.* / send.* (websocket devnet VM rusak).
// Settlement: redeemPair(min YES,NO) dulu, lalu claimWinnings HANYA kalau
// builder memegang token sisi pemenang (> 0). Kalau builder hanya pegang
// token sisi kalah, tidak ada yang bisa di-claim (dicatat, bukan error).
// Usage: node resolve-market.cjs --file=kilat-market-1.json --side=no
// Output: update JSON (resolve + settlement), print semua sig.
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

const RPC = process.env.RPC_URL || "https://api.devnet.solana.com";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");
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
  throw new Error("timeout waiting for finalization of " + sig);
}

async function tokenBalRaw(conn, ata) {
  try {
    const b = await conn.getTokenAccountBalance(ata);
    return { raw: BigInt(b.value.amount), ui: Number(b.value.uiAmount) };
  } catch { return { raw: 0n, ui: 0 }; }
}

async function main() {
  const fileArg = process.argv.find((a) => a.startsWith("--file="));
  const sideArg = process.argv.find((a) => a.startsWith("--side="));
  if (!fileArg || !sideArg || !["--side=yes", "--side=no"].includes(sideArg)) {
    throw new Error("usage: node resolve-market.cjs --file=kilat-market-N.json --side=yes|no");
  }
  const side = sideArg.split("=")[1];
  const inFile = fileArg.split("=")[1];

  const rec = JSON.parse(fs.readFileSync(inFile, "utf8"));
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

  const endTs = rec.endTs || Math.floor(new Date(rec.createdAt).getTime() / 1000) + (rec.durationSecs || 0);
  const nowSec = Math.floor(Date.now() / 1000);
  console.log("market", rec.name, "| marketId", rec.marketId, "| now", new Date(nowSec * 1000).toISOString(), "| endTs", new Date(endTs * 1000).toISOString());
  if (nowSec <= endTs) throw new Error("market belum berakhir; JANGAN resolve prematur.");

  const m = await client.fetchMarket(market);
  if (!m) throw new Error("fetchMarket null for " + market.toBase58());
  console.log("winningSide sebelum resolve:", m.winningSide, "(0 = belum di-resolve)");
  if (Number(m.winningSide) !== 0) throw new Error("market SUDAH di-resolve (winningSide " + m.winningSide + "); jangan resolve dua kali.");

  const solBefore = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcBefore = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  const yesBefore = await tokenBalRaw(conn, yesAta);
  const noBefore = await tokenBalRaw(conn, noAta);
  console.log(`Saldo sebelum: SOL ${solBefore.toFixed(4)} | mUSDC ${usdcBefore} | YES ${yesBefore.ui} | NO ${noBefore.ui}`);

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

  // 3) claimWinnings HANYA kalau builder pegang token sisi pemenang.
  const winBefore = side === "yes" ? yesBefore : noBefore;
  let claimSig = null;
  if (winBefore.raw > 0n) {
    let claimIx;
    try {
      claimIx = await client.ix.claimWinnings({ signer: kp.publicKey, market, collateralMint: USDC_MINT });
    } catch (e) {
      console.log("ix.claimWinnings tanpa amount gagal, coba dengan amount 1:", e.message);
      claimIx = await client.ix.claimWinnings({ signer: kp.publicKey, market, amount: 1, collateralMint: USDC_MINT });
    }
    claimSig = await sendAndConfirmHttp(conn, [
      ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }),
      createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
      claimIx,
    ], [kp]);
    console.log("claimWinnings sig", claimSig);
  } else {
    console.log(`claimWinnings dilewati: builder tidak pegang token ${side.toUpperCase()} (sisi pemenang) — posisi ${side === "yes" ? "NO" : "YES"} ${side === "yes" ? noBefore.ui : yesBefore.ui} hangus (uang test devnet)`);
  }

  await sleep(1000);
  const solAfter = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcAfter = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  const yesAfter = await tokenBalRaw(conn, yesAta);
  const noAfter = await tokenBalRaw(conn, noAta);
  console.log(`DONE. SOL ${solBefore.toFixed(4)} -> ${solAfter.toFixed(4)} | mUSDC ${usdcBefore} -> ${usdcAfter} (delta ${(usdcAfter - usdcBefore).toFixed(6)}) | YES ${yesBefore.ui} -> ${yesAfter.ui} | NO ${noBefore.ui} -> ${noAfter.ui}`);
  console.log(`explorer market: https://solscan.io/account/${market.toBase58()}?cluster=devnet`);

  rec.resolve = {
    side, resolveSig, redeemSig, claimSig,
    balances: { solBefore, solAfter, musdcBefore: usdcBefore, musdcAfter: usdcAfter, yesBefore: yesBefore.ui, yesAfter: yesAfter.ui, noBefore: noBefore.ui, noAfter: noAfter.ui },
    resolvedAt: new Date().toISOString(),
  };
  fs.writeFileSync(inFile, JSON.stringify(rec, null, 2));
  console.log("updated", inFile);
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
