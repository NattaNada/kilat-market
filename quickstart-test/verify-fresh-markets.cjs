// Verify fresh Kilat markets on-chain (read-only, HTTP-only).
const fs = require("fs");
const { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } = require("@solana/web3.js");
const { AnchorProvider, Wallet } = require("@anchor-lang/core");
const { getAssociatedTokenAddressSync } = require("@solana/spl-token");
const { PmAmmClient } = require("@pm-amm/sdk");

const RPC = "https://api.devnet.solana.com";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");

async function main() {
  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync("./devnet-wallet.json", "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  const provider = new AnchorProvider(conn, new Wallet(kp), { commitment: "confirmed" });
  const client = PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT);

  for (const f of ["./kilat-market-4.json", "./kilat-market-5.json"]) {
    const j = JSON.parse(fs.readFileSync(f, "utf8"));
    const pda = new PublicKey(j.marketPda);
    const m = await client.fetchMarket(pda);
    const endTs = m.endTs.toNumber();
    const endUtc = new Date(endTs * 1000).toISOString();
    const endWib = new Date(endTs * 1000).toLocaleString("en-GB", { timeZone: "Asia/Jakarta", hour12: false }) + " WIB";
    const createdUtc = new Date(j.createdAt).toISOString();
    const createdWib = new Date(j.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Jakarta", hour12: false }) + " WIB";
    console.log(JSON.stringify({
      file: f, name: j.name, marketId: j.marketId, marketPda: j.marketPda,
      winningSide: m.winningSide, // 0 = unresolved
      endTs, endUtc, endWib, createdUtc, createdWib,
      createSig: j.createSig, swapSig: j.swapSig,
    }, null, 2));
    // also confirm PDA account exists via raw RPC
    const acc = await conn.getAccountInfo(pda);
    console.log("  PDA account exists:", !!acc, "| lamports:", acc ? acc.lamports : null);
  }

  const sol = (await conn.getBalance(kp.publicKey)) / LAMPORTS_PER_SOL;
  const usdcAta = getAssociatedTokenAddressSync(USDC_MINT, kp.publicKey);
  const usdc = Number((await conn.getTokenAccountBalance(usdcAta)).value.uiAmount);
  console.log("builder balances AFTER:", "SOL", sol.toFixed(6), "| mUSDC", usdc.toFixed(6));
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
