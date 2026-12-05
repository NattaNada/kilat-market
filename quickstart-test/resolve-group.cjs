// Kilat Market — resolve grup G1 "Inter vs Genoa — Coppa Italia" (HTTP-only).
// Devnet only. Verifikasi hasil SUDAH dilakukan SEBELUM script ini dan
// dicatat di RESOLUTION_LOG.md — script ini TIDAK menilai skor, hanya
// mengeksekusi --leg yang diberikan.
// Pola tx disalin dari resolve-market.cjs (terbukti PASS 1 Des) +
// flows.resolveGroup di SDK (header resolveGroup + cascade
// resolveGroupLeg per leg, di sini digabung dalam SATU tx karena hanya
// 3 leg — sama seperti chunk pertama chunkWithHeader di SDK).
//   client.ix.resolveGroup({ authority, group, winningLeg })
//   client.ix.resolveGroupLeg({ group, market, legIndex })
// JANGAN pakai SDK flows.* / send.* (websocket devnet VM rusak).
// Settlement: TIDAK ADA — builder tidak pegang token arah di leg G1
// (hanya seed likuiditas 20 mUSDC/leg, tanpa swap); klaim hanya untuk
// pemegang token leg pemenang, via frontend. LP deposit 20 mUSDC/leg
// tetap terkunci (claimLpResiduals belum dites — bukan bagian resolve).
// Usage: node resolve-group.cjs --file=kilat-group-1.json --leg=0
//        node resolve-group.cjs --file=kilat-group-1.json --leg=0 --check-only
// Output: update JSON (resolve), print semua sig + verifikasi on-chain.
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

async function main() {
  const fileArg = process.argv.find((a) => a.startsWith("--file="));
  const legArg = process.argv.find((a) => a.startsWith("--leg="));
  const checkOnly = process.argv.includes("--check-only");
  if (!fileArg || !legArg) {
    throw new Error("usage: node resolve-group.cjs --file=kilat-group-1.json --leg=0 [--check-only]");
  }
  const winningLeg = Number(legArg.split("=")[1]);
  const inFile = fileArg.split("=")[1];

  const rec = JSON.parse(fs.readFileSync(inFile, "utf8"));
  if (!Number.isInteger(winningLeg) || winningLeg < 0 || winningLeg >= rec.legs.length) {
    throw new Error(`--leg harus 0..${rec.legs.length - 1}, dapat ${legArg}`);
  }
  const group = new PublicKey(rec.groupPda);
  const legMarkets = rec.legs.map((l) => new PublicKey(l.marketPda));

  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);

  const nowSec = Math.floor(Date.now() / 1000);
  console.log(`group "${rec.name}" | groupId ${rec.groupId} | now ${new Date(nowSec * 1000).toISOString()} | endTs ${new Date(rec.endTs * 1000).toISOString()}`);
  if (nowSec <= rec.endTs) throw new Error("grup belum berakhir; JANGAN resolve prematur.");

  const g = await client.fetchGroup(group);
  if (!g) throw new Error("fetchGroup null for " + group.toBase58());
  console.log("winningLeg sebelum resolve:", g.winningLeg, "(255 = belum di-resolve)");
  for (let i = 0; i < legMarkets.length; i++) {
    const m = await client.fetchMarket(legMarkets[i]);
    console.log(`leg ${i} "${rec.legs[i].legName}" winningSide:`, m ? m.winningSide : "null", "(0 = belum di-resolve)");
  }
  if (Number(g.winningLeg) !== 255) throw new Error("grup SUDAH di-resolve (winningLeg " + g.winningLeg + "); jangan resolve dua kali.");

  if (checkOnly) {
    console.log("CHECK-ONLY: tidak ada tx yang dikirim. Grup siap di-resolve ke leg", winningLeg, `("${rec.legs[winningLeg].legName}")`);
    return;
  }

  const solBefore = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  console.log(`Saldo sebelum: SOL ${solBefore.toFixed(4)} | wallet ${kp.publicKey.toBase58()}`);

  // 1) header resolveGroup + cascade resolveGroupLeg per leg, satu tx.
  const headerIx = await client.ix.resolveGroup({ authority: kp.publicKey, group, winningLeg });
  const legIxs = [];
  for (let i = 0; i < legMarkets.length; i++) {
    legIxs.push(await client.ix.resolveGroupLeg({ group, market: legMarkets[i], legIndex: i }));
  }
  const resolveSig = await sendAndConfirmHttp(conn, [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }),
    headerIx,
    ...legIxs,
  ], [kp]);
  console.log("resolveGroup sig", resolveSig);
  await sleep(1000);

  // 2) verifikasi on-chain: winningLeg + tiap leg winningSide.
  const g2 = await client.fetchGroup(group);
  console.log("winningLeg sesudah resolve:", g2.winningLeg, "(harapkan", winningLeg + ")");
  if (Number(g2.winningLeg) !== winningLeg) throw new Error("winningLeg tidak sesuai: " + g2.winningLeg);
  for (let i = 0; i < legMarkets.length; i++) {
    const m = await client.fetchMarket(legMarkets[i]);
    const expected = i === winningLeg ? 1 : 2; // leg menang -> YES=1, leg kalah -> NO=2
    console.log(`leg ${i} "${rec.legs[i].legName}" winningSide sesudah:`, m.winningSide, "(harapkan", expected + ")");
    if (Number(m.winningSide) !== expected) throw new Error(`leg ${i} winningSide tidak sesuai: ${m.winningSide}`);
  }

  await sleep(1000);
  const solAfter = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  console.log(`DONE. SOL ${solBefore.toFixed(4)} -> ${solAfter.toFixed(4)} | winningLeg ${winningLeg} ("${rec.legs[winningLeg].legName}") terverifikasi on-chain`);
  console.log(`explorer group: https://solscan.io/account/${group.toBase58()}?cluster=devnet`);
  console.log(`explorer tx: https://solscan.io/tx/${resolveSig}?cluster=devnet`);

  rec.resolve = {
    winningLeg, winningLegName: rec.legs[winningLeg].legName, resolveSig,
    balances: { solBefore, solAfter },
    resolvedAt: new Date().toISOString(),
  };
  fs.writeFileSync(inFile, JSON.stringify(rec, null, 2));
  console.log("updated", inFile);
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
