// Kilat Market — test claimLpResiduals untuk deposit LP builder (HTTP-only).
// Devnet only. Script ini TIDAK menilai harga dan TIDAK me-resolve market;
// hanya mengklaim residual LP (excessYes/excessNo) di market yang SUDAH
// di-resolve. Pola tx disalin dari resolve-market.cjs (terbukti PASS):
//   client.ix.* + sendRawTransaction + polling getSignatureStatuses.
//   JANGAN pakai SDK flows.* / send.* (websocket devnet VM rusak).
//
// Market yang dicakup (--all): M1/M2/M3/M4/M5 (deposit 50 mUSDC each),
// TEST (10 mUSDC), G1 legs (seed 20 mUSDC/leg x 3). Total deposit builder
// 320 mUSDC. Market yang belum di-resolve dilewati (dicatat, bukan error)
// — jalankan resolve M4/M5 dulu sebelum script ini.
// Per market: baca LpPosition (shares, collateralDeposited, excessYes,
// excessNo). Klaim hanya kalau excessYes+excessNo > 0. Catat signature +
// delta mUSDC per market. Hasil ditulis ke claim-lp-residuals-YYYYMMDD.json.
// Catatan: claimLpResiduals me-mint token YES/NO residual ke builder;
// token itu BUKAN mUSDC — sesudah klaim, cek saldo YES/NO dan (kalau ada
// saldo sisi pemenang) klaim via claimWinnings/redeemPair terpisah.
//
// Usage: node claim-lp-residuals.cjs --all
//        node claim-lp-residuals.cjs --file=kilat-market-1.json [--file=...]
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

const MARKET_FILES = [
  "kilat-market-1.json",
  "kilat-market-2.json",
  "kilat-market-3.json",
  "kilat-market-4.json",
  "kilat-market-5.json",
  "kilat-test-e2e.json",
];

function loadTargets() {
  const fileArgs = process.argv.filter((a) => a.startsWith("--file=")).map((a) => a.split("=")[1]);
  const targets = [];
  if (process.argv.includes("--all") || fileArgs.length === 0) {
    for (const f of MARKET_FILES) {
      const rec = JSON.parse(fs.readFileSync(f, "utf8"));
      targets.push({ label: rec.name, file: f, marketPda: rec.marketPda, depositUsdc: rec.depositUsdc });
    }
    const g = JSON.parse(fs.readFileSync("kilat-group-1.json", "utf8"));
    const legNames = g.legNames || ["Leg 0", "Leg 1", "Leg 2"];
    g.legs.forEach((leg, i) => {
      targets.push({ label: `G1 ${legNames[i] || "Leg " + i}`, file: "kilat-group-1.json", marketPda: leg.marketPda, depositUsdc: g.budgetPerLegUsdc });
    });
  } else {
    for (const f of fileArgs) {
      const rec = JSON.parse(fs.readFileSync(f, "utf8"));
      targets.push({ label: rec.name, file: f, marketPda: rec.marketPda, depositUsdc: rec.depositUsdc });
    }
  }
  return targets;
}

async function main() {
  const targets = loadTargets();
  console.log(`claimLpResiduals: ${targets.length} market target`);
  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);
  const usdcAta = getAssociatedTokenAddressSync(USDC_MINT, kp.publicKey);

  const solBefore = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcBefore = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  console.log(`Saldo awal: SOL ${solBefore.toFixed(4)} | mUSDC ${usdcBefore}`);

  const results = [];
  for (const t of targets) {
    const market = new PublicKey(t.marketPda);
    const yesMint = client.yesMint(market);
    const noMint = client.noMint(market);
    const yesAta = getAssociatedTokenAddressSync(yesMint, kp.publicKey);
    const noAta = getAssociatedTokenAddressSync(noMint, kp.publicKey);
    const entry = { label: t.label, marketPda: t.marketPda, depositUsdc: t.depositUsdc };
    try {
      const m = await client.fetchMarket(market);
      if (!m) { entry.status = "skip"; entry.reason = "fetchMarket null"; console.log(`- ${t.label}: SKIP (market tidak ditemukan on-chain)`); results.push(entry); continue; }
      entry.winningSide = Number(m.winningSide);
      if (entry.winningSide === 0) { entry.status = "skip"; entry.reason = "belum di-resolve (winningSide 0)"; console.log(`- ${t.label}: SKIP (belum di-resolve)`); results.push(entry); continue; }
      const lp = await client.fetchLpPosition(market, kp.publicKey);
      if (!lp) { entry.status = "skip"; entry.reason = "tidak ada LpPosition builder"; console.log(`- ${t.label}: SKIP (tidak ada LP position)`); results.push(entry); continue; }
      const excessYes = Number(lp.excessYes) / 1e6;
      const excessNo = Number(lp.excessNo) / 1e6;
      entry.lp = { shares: lp.shares.toString(), collateralDeposited: Number(lp.collateralDeposited) / 1e6, excessYes, excessNo };
      console.log(`- ${t.label}: winningSide ${entry.winningSide} | shares ${lp.shares.toString()} | deposited ${entry.lp.collateralDeposited} | excess YES ${excessYes} / NO ${excessNo}`);
      if (excessYes + excessNo <= 0) { entry.status = "skip"; entry.reason = "excess 0 — tidak ada yang bisa diklaim"; console.log(`  SKIP (excess 0)`); results.push(entry); continue; }
      const yesBefore = await tokenBalRaw(conn, yesAta);
      const noBefore = await tokenBalRaw(conn, noAta);
      const ix = await client.ix.claimLpResiduals({ signer: kp.publicKey, market });
      const sig = await sendAndConfirmHttp(conn, [
        ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }),
        createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, usdcAta, kp.publicKey, USDC_MINT),
        // claimLpResiduals mints residual YES/NO to user_yes/user_no — the
        // program requires those ATAs to already exist (AccountNotInitialized
        // 0xbc4 on G1 legs, 5 Des). Create them idempotently first.
        createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, yesAta, kp.publicKey, yesMint),
        createAssociatedTokenAccountIdempotentInstruction(kp.publicKey, noAta, kp.publicKey, noMint),
        ix,
      ], [kp]);
      await sleep(1000);
      const yesAfter = await tokenBalRaw(conn, yesAta);
      const noAfter = await tokenBalRaw(conn, noAta);
      const lpAfter = await client.fetchLpPosition(market, kp.publicKey);
      entry.status = "claimed";
      entry.claimSig = sig;
      entry.yesBefore = yesBefore.ui; entry.yesAfter = yesAfter.ui;
      entry.noBefore = noBefore.ui; entry.noAfter = noAfter.ui;
      entry.excessAfter = lpAfter ? { excessYes: Number(lpAfter.excessYes) / 1e6, excessNo: Number(lpAfter.excessNo) / 1e6 } : null;
      console.log(`  CLAIMED sig ${sig} | YES ${yesBefore.ui} -> ${yesAfter.ui} | NO ${noBefore.ui} -> ${noAfter.ui} | excess sesudah ${JSON.stringify(entry.excessAfter)}`);
    } catch (e) {
      entry.status = "error";
      entry.reason = e.message;
      console.log(`- ${t.label}: ERROR ${e.message}`);
    }
    results.push(entry);
  }

  await sleep(1000);
  const solAfter = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcAfter = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  console.log(`DONE. SOL ${solBefore.toFixed(4)} -> ${solAfter.toFixed(4)} | mUSDC ${usdcBefore} -> ${usdcAfter} (delta ${(usdcAfter - usdcBefore).toFixed(6)})`);
  const claimed = results.filter((r) => r.status === "claimed").length;
  const skipped = results.filter((r) => r.status === "skip").length;
  const errored = results.filter((r) => r.status === "error").length;
  console.log(`Ringkasan: claimed ${claimed} | skip ${skipped} | error ${errored}`);
  const outFile = `claim-lp-residuals-${new Date().toISOString().slice(0, 10)}.json`;
  fs.writeFileSync(outFile, JSON.stringify({ ranAt: new Date().toISOString(), solBefore, solAfter, musdcBefore: usdcBefore, musdcAfter: usdcAfter, results }, null, 2));
  console.log("wrote", outFile);
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
