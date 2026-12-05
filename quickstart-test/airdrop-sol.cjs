// Day 0 fix: request a public devnet SOL airdrop with HTTP-only polling.
// The stock quickstart's confirmTransaction() hangs on the websocket
// (wss to api.devnet.solana.com fails TLS in this VM), even when the
// transaction already landed. This script never uses the websocket:
// it polls getSignatureStatuses over plain HTTPS.
// Devnet only. One attempt, no retry loop.
const fs = require("fs");
const { Connection, Keypair, LAMPORTS_PER_SOL } = require("@solana/web3.js");

const RPC = "https://api.devnet.solana.com";
const WALLET_FILE = "./devnet-wallet.json";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFinalized(conn, sig, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const st = await conn.getSignatureStatuses([sig], { searchTransactionHistory: true });
    const v = st.value[0];
    if (v && v.confirmationStatus === "finalized") return v;
    if (v && v.err) throw new Error("tx failed on-chain: " + JSON.stringify(v.err));
    await sleep(3000);
  }
  throw new Error("timeout waiting for finalization of " + sig);
}

async function main() {
  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  console.log("wallet", kp.publicKey.toBase58());
  console.log("SOL before:", (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL);
  console.log("requesting airdrop 1 SOL...");
  const sig = await conn.requestAirdrop(kp.publicKey, 1 * LAMPORTS_PER_SOL);
  console.log("airdrop sig:", sig);
  const v = await waitFinalized(conn, sig);
  console.log("airdrop finalized at slot", v.slot);
  console.log("SOL after:", (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL);
}
main().catch((e) => { console.error("AIRDROP_FAILED:", e.message); process.exit(1); });
