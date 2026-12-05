import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import type { Connection, PublicKey } from "@solana/web3.js";
import type { MarketAccount, PmAmmClient } from "@pm-amm/sdk";
import { decodeName } from "@pm-amm/sdk";
import { marketState } from "./pm-amm-helpers";

export interface ListedMarket {
  pda: PublicKey;
  account: MarketAccount;
  name: string;
  yesPct: number;
  secondsLeft: number;
  expired: boolean;
  resolved: boolean;
  winner: "yes" | "no" | null;
  endTs: number;
}

export interface Position {
  yes: number;
  no: number;
}

export function toListedMarket(pda: PublicKey, account: MarketAccount): ListedMarket {
  const s = marketState(account);
  return {
    pda,
    account,
    name: decodeName(account.name) || "(tanpa nama)",
    yesPct: s.price * 100,
    secondsLeft: s.secondsLeft,
    expired: s.expired,
    resolved: s.resolved,
    winner: s.winner,
    endTs: account.endTs.toNumber(),
  };
}

/** Saldo token YES/NO user di satu market (0 kalau ATA belum ada). */
export async function fetchPosition(
  connection: Connection,
  client: PmAmmClient,
  marketPda: PublicKey,
  owner: PublicKey,
): Promise<Position> {
  const read = async (mint: PublicKey): Promise<number> => {
    const ata = getAssociatedTokenAddressSync(mint, owner);
    try {
      const bal = await connection.getTokenAccountBalance(ata);
      return Number(bal.value.uiAmount ?? 0);
    } catch {
      return 0; // ATA belum dibuat = belum pernah pegang token ini
    }
  };
  const [yes, no] = await Promise.all([
    read(client.yesMint(marketPda)),
    read(client.noMint(marketPda)),
  ]);
  return { yes, no };
}

export function solscanAccountUrl(addr: string): string {
  return `https://solscan.io/account/${addr}?cluster=devnet`;
}

export function solscanTxUrl(sig: string): string {
  return `https://solscan.io/tx/${sig}?cluster=devnet`;
}
