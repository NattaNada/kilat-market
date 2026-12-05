import { useState } from "react";
import { shortAddr } from "../lib/constants";
import type { useBurnerWallet } from "../lib/useBurnerWallet";

type Burner = ReturnType<typeof useBurnerWallet>;

const STATUS_LABEL: Record<Burner["status"], string> = {
  loading: "Menyiapkan wallet…",
  funding: "Mend danai wallet dari faucet…",
  ready: "Siap trade",
  error: "Gagal mendanai",
};

export function WalletBar({ burner }: { burner: Burner }) {
  const { publicKey, balances, status, error, refresh, fundAgain, reset, exportKey } = burner;
  const [copied, setCopied] = useState("");

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("Gagal menyalin");
    }
  };

  const lowSol = balances !== null && balances.sol < 0.003;

  return (
    <section className="card walletbar" aria-label="Wallet burner">
      <h2>Wallet kamu (burner, devnet)</h2>
      <p className="muted">
        Status: <b>{STATUS_LABEL[status]}</b>
        {publicKey ? (
          <>
            {" · "}
            <span className="addr">{shortAddr(publicKey.toBase58())}</span>{" "}
            <button
              type="button"
              className="ghost"
              onClick={() => copy(publicKey.toBase58(), "Alamat disalin")}
            >
              Salin alamat
            </button>
          </>
        ) : null}
      </p>

      {balances ? (
        <p className="balances">
          {balances.usdc.toLocaleString("id-ID")} mUSDC · {balances.sol.toFixed(4)} SOL
        </p>
      ) : (
        <p className="muted">Saldo belum dimuat…</p>
      )}

      {status === "ready" && lowSol ? (
        <p className="warning">
          SOL kamu {balances?.sol.toFixed(4) ?? 0} — kurang dari 0,003 SOL, trade pertama bisa
          gagal karena fee. Faucet pm-AMM sebelum hackathon memberi 0 SOL; coba “Danai lagi”
          setelah 1 Des, saat drip SOL hackathon aktif.
        </p>
      ) : null}

      {status === "error" && error ? (
        <p className="error">
          {error} — faucet membatasi 1 klaim/jam/wallet. Coba lagi nanti, atau buat wallet
          baru.
        </p>
      ) : null}

      <div className="row">
        <button type="button" onClick={() => void refresh()}>
          Muat ulang saldo
        </button>
        <button type="button" onClick={() => void fundAgain()}>
          Danai lagi
        </button>
        <button type="button" onClick={() => copy(exportKey() ?? "", "Kunci disalin")}>
          Salin kunci
        </button>
        <button type="button" onClick={() => reset()}>
          Wallet baru
        </button>
      </div>
      {copied ? <p className="small success">{copied}</p> : null}
      <p className="small muted">
        Wallet burner tersimpan di localStorage browser ini, hanya untuk uang test devnet.
        Jangan kirim dana asli ke alamat ini.
      </p>
    </section>
  );
}
