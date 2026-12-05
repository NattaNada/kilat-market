import { PublicKey } from "@solana/web3.js";

/** Semua konstanta devnet — JANGAN ganti ke mainnet di app ini. */
export const DEVNET_RPC = "https://api.devnet.solana.com";
export const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
export const MUSDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ");

export const REFERENCE_APP_URL = "https://pm-amm-devnet.vercel.app";
export const HACKATHON_URL =
  "https://hackathons.solana.com/hackathons/perps-and-prediction-markets";
export const FAUCET_SOL_URL = "https://faucet.solana.com";

/** Jumlah trade default di UI (mUSDC, human units). */
export const DEFAULT_TRADE_AMOUNT = 5;
/** Buat market: durasi minimum on-chain 300 detik. */
export const MIN_DURATION_SECS = 300;
/** Refresh daftar market: ≥15 detik (RPC devnet publik rate-limit 429). */
export const MARKETS_POLL_MS = 20_000;

export function shortAddr(addr: string): string {
  return addr.length > 12 ? `${addr.slice(0, 4)}…${addr.slice(-4)}` : addr;
}

export function formatTimeLeft(secondsLeft: number): string {
  if (secondsLeft <= 0) return "Berakhir";
  const h = Math.floor(secondsLeft / 3600);
  const m = Math.floor((secondsLeft % 3600) / 60);
  const s = secondsLeft % 60;
  if (h > 0) return `${h} jam ${m} mnt`;
  if (m > 0) return `${m} mnt ${s} dtk`;
  return `${s} dtk`;
}

export function formatEndTime(endTsSecs: number): string {
  return new Date(endTsSecs * 1000).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
