import { useCallback, useEffect, useState } from "react";
import type { Connection, PublicKey } from "@solana/web3.js";
import type { PmAmmClient, SwapDirection } from "@pm-amm/sdk";
import { minOutput, quoteSwap, type SwapQuote } from "../lib/pm-amm-helpers";
import {
  fetchPosition,
  solscanAccountUrl,
  solscanTxUrl,
  type ListedMarket,
  type Position,
} from "../lib/markets";
import { DEFAULT_TRADE_AMOUNT, formatEndTime, formatTimeLeft } from "../lib/constants";

interface Props {
  market: ListedMarket;
  client: PmAmmClient | null;
  connection: Connection;
  owner: PublicKey | null;
  /** Dipanggil setelah trade/claim/redeem sukses — parent me-refresh daftar + saldo. */
  onTradeDone: () => void;
}

interface PendingTrade {
  side: "yes" | "no";
  direction: SwapDirection;
  amountRaw: number;
  quote: SwapQuote;
}

function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("TransactionExpiredTimeoutError") || msg.includes("not confirmed")) {
    return (
      `${msg} — transaksi mungkin SUDAH masuk chain (websocket devnet di VM ini ` +
      `sering timeout padahal tx landed). Cek saldo/posisi kamu, lalu cek Solscan.`
    );
  }
  if (msg.includes("SlippageExceeded") || msg.includes("6007")) {
    return `${msg} — quote kedaluwarsa. Muat ulang market lalu coba lagi dengan jumlah lebih kecil.`;
  }
  if (msg.includes("insufficient") || msg.includes("0x1")) {
    return `${msg} — saldo SOL/mUSDC tidak cukup untuk fee + trade. Danai wallet dulu.`;
  }
  return msg;
}

export function MarketCard({ market, client, connection, owner, onTradeDone }: Props) {
  const [amount, setAmount] = useState<number>(DEFAULT_TRADE_AMOUNT);
  const [pending, setPending] = useState<PendingTrade | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSig, setLastSig] = useState<string | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [posNonce, setPosNonce] = useState(0);

  const loadPosition = useCallback(() => {
    if (!client || !owner) {
      setPosition(null);
      return;
    }
    void fetchPosition(connection, client, market.pda, owner)
      .then(setPosition)
      .catch(() => setPosition(null));
  }, [client, connection, market.pda, owner]);

  useEffect(() => {
    loadPosition();
  }, [loadPosition, posNonce]);

  const canTrade = client !== null && owner !== null && !market.resolved && !market.expired;

  const startTrade = (side: "yes" | "no") => {
    setError(null);
    setLastSig(null);
    if (!canTrade || !client) return;
    const amountRaw = Math.floor(amount * 1_000_000);
    if (!Number.isFinite(amountRaw) || amountRaw <= 0) {
      setError("Jumlah harus lebih dari 0 mUSDC.");
      return;
    }
    const direction: SwapDirection = side === "yes" ? "usdcToYes" : "usdcToNo";
    try {
      // Quote WAJIB lewat helper (bukan hand-roll) — lihat kit/pm-amm-helpers.ts.
      const quote = quoteSwap(market.account, direction, amountRaw);
      setPending({ side, direction, amountRaw, quote });
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  const confirmTrade = async () => {
    if (!pending || !client) return;
    setBusy(true);
    setError(null);
    try {
      const sig = await client.send.swap(
        market.pda,
        pending.direction,
        pending.amountRaw,
        minOutput(pending.quote), // slippage 1%
      );
      setLastSig(sig);
      setPending(null);
      setPosNonce((n) => n + 1);
      onTradeDone();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const claim = async () => {
    if (!client) return;
    setBusy(true);
    setError(null);
    try {
      const sig = await client.send.claimWinnings(market.pda);
      setLastSig(sig);
      setPosNonce((n) => n + 1);
      onTradeDone();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const redeem = async () => {
    if (!client || !position) return;
    setBusy(true);
    setError(null);
    try {
      // redeemPair: tukar pasangan YES+NO yang sama jumlahnya jadi mUSDC (raw 6dp).
      const pairRaw = Math.floor(Math.min(position.yes, position.no) * 1_000_000);
      const sig = await client.send.redeemPair(market.pda, pairRaw);
      setLastSig(sig);
      setPosNonce((n) => n + 1);
      onTradeDone();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const statusLabel = market.resolved
    ? `Selesai — pemenang: ${market.winner === "yes" ? "YES" : "NO"}`
    : market.expired
      ? "Berakhir — menunggu resolusi creator"
      : `Aktif · sisa ${formatTimeLeft(market.secondsLeft)}`;

  const winningBalance =
    market.winner === "yes" ? (position?.yes ?? 0) : market.winner === "no" ? (position?.no ?? 0) : 0;

  return (
    <article className="card">
      <div className="market-head">
        <h3>{market.name}</h3>
        <span className="pct">{market.yesPct.toFixed(1)}% YES</span>
      </div>
      <div className="pricebar" aria-label={`Harga YES ${market.yesPct.toFixed(1)} persen`}>
        <div className="yesfill" style={{ width: `${market.yesPct}%` }} />
      </div>
      <p className="market-meta">
        {statusLabel} · berakhir {formatEndTime(market.endTs)} ·{" "}
        <a href={solscanAccountUrl(market.pda.toBase58())} target="_blank" rel="noreferrer">
          Solscan
        </a>
      </p>

      {position && (position.yes > 0 || position.no > 0) ? (
        <p className="position">
          Posisi kamu: <b>{position.yes.toLocaleString("id-ID")} YES</b> ·{" "}
          <b>{position.no.toLocaleString("id-ID")} NO</b>
          {position.yes > 0 && position.no > 0 ? (
            <>
              {" · "}
              <button type="button" disabled={busy} onClick={() => void redeem()}>
                Tukar pasangan jadi mUSDC
              </button>
            </>
          ) : null}
        </p>
      ) : null}

      {market.resolved && winningBalance > 0 ? (
        <p>
          <button type="button" className="primary" disabled={busy} onClick={() => void claim()}>
            Klaim kemenangan ({winningBalance.toLocaleString("id-ID")} token × 1 mUSDC)
          </button>
        </p>
      ) : null}

      {canTrade ? (
        <>
          <div className="trade-row">
            <input
              type="number"
              min={0.1}
              step={0.5}
              value={amount}
              aria-label="Jumlah mUSDC"
              onChange={(e) => setAmount(Number(e.target.value))}
            />
            <span>mUSDC</span>
            <button type="button" className="yes" disabled={busy} onClick={() => startTrade("yes")}>
              Beli YES
            </button>
            <button type="button" className="no" disabled={busy} onClick={() => startTrade("no")}>
              Beli NO
            </button>
          </div>

          {pending ? (
            <div className="quote">
              <p>
                Konfirmasi: bayar <b>{(pending.amountRaw / 1_000_000).toLocaleString("id-ID")} mUSDC</b>{" "}
                untuk ±{" "}
                <b>
                  {(pending.quote.out / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })}{" "}
                  token {pending.side === "yes" ? "YES" : "NO"}
                </b>{" "}
                (fee ±{(pending.quote.fee / 1_000_000).toFixed(2)} mUSDC, slippage maks 1%).
              </p>
              <div className="trade-row">
                <button type="button" className="primary" disabled={busy} onClick={() => void confirmTrade()}>
                  {busy ? "Mengirim…" : "Ya, trade sekarang"}
                </button>
                <button type="button" disabled={busy} onClick={() => setPending(null)}>
                  Batal
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <p className="muted">
          {market.resolved || market.expired
            ? "Market ini sudah tidak bisa di-trade."
            : "Siapkan wallet burner dulu (di atas) untuk trade."}
        </p>
      )}

      {error ? <p className="error">{error}</p> : null}
      {lastSig ? (
        <p className="small success">
          Transaksi terkirim:{" "}
          <a href={solscanTxUrl(lastSig)} target="_blank" rel="noreferrer">
            {lastSig.slice(0, 12)}…
          </a>
        </p>
      ) : null}
    </article>
  );
}
