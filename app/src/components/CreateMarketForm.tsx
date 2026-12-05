import { useState } from "react";
import type { PmAmmClient } from "@pm-amm/sdk";
import { MIN_DURATION_SECS, REFERENCE_APP_URL } from "../lib/constants";

const DURATION_PRESETS = [
  { label: "1 jam", secs: 3600 },
  { label: "1 hari", secs: 86400 },
  { label: "7 hari", secs: 7 * 86400 },
];

interface Props {
  client: PmAmmClient | null;
  /** Dipanggil setelah market berhasil dibuat — parent me-refresh daftar. */
  onCreated: () => void;
}

export function CreateMarketForm({ client, onCreated }: Props) {
  const [name, setName] = useState("Will BTC rise in the next hour?");
  const [durationSecs, setDurationSecs] = useState(3600);
  const [customDuration, setCustomDuration] = useState("");
  const [pricePct, setPricePct] = useState(50);
  const [deposit, setDeposit] = useState(50);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ marketPda: string; signature: string } | null>(null);

  const effectiveDuration = customDuration ? Number(customDuration) : durationSecs;

  const submit = async () => {
    setError(null);
    setResult(null);
    if (!client) {
      setError("Wallet burner belum siap — tunggu status 'Siap trade' di atas.");
      return;
    }
    const nameBytes = new TextEncoder().encode(name.trim()).length;
    if (nameBytes < 1 || nameBytes > 64) {
      setError(`Nama market harus 1–64 byte UTF-8 (saat ini ${nameBytes} byte).`);
      return;
    }
    if (!Number.isFinite(effectiveDuration) || effectiveDuration < MIN_DURATION_SECS) {
      setError(`Durasi minimum ${MIN_DURATION_SECS} detik (5 menit).`);
      return;
    }
    if (!Number.isFinite(pricePct) || pricePct < 1 || pricePct > 99) {
      setError("Harga awal YES harus 1–99%.");
      return;
    }
    if (!Number.isFinite(deposit) || deposit <= 0) {
      setError("Deposit likuiditas harus lebih dari 0 mUSDC.");
      return;
    }

    setBusy(true);
    try {
      // send.createMarket: human units untuk deposit; durasi dalam detik.
      const r = await client.send.createMarket({
        name: name.trim(),
        durationSecs: Math.floor(effectiveDuration),
        initialPriceBps: Math.round(pricePct * 100),
        depositUsdc: deposit,
      });
      setResult({ marketPda: r.marketPda, signature: r.signature });
      onCreated();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("insufficient") || msg.includes("0x1") || msg.includes("Attempt to debit")) {
        setError(
          `${msg} — membuat market butuh ~0,04 SOL untuk fee/rent, sedangkan wallet burner ` +
            `hanya didanai 0,02 SOL. Buat market dari builder wallet (quickstart-test/) ` +
            `setelah diisi devnet SOL, bukan dari wallet burner.`,
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" aria-label="Buat market baru">
      <h2>Buat market baru</h2>
      <p className="muted">
        Market dibuat dengan wallet burner kamu — kamu jadi creator sekaligus resolver-nya.
        Resolusi masih manual setelah market berakhir.
      </p>

      <div className="form-grid">
        <div>
          <label htmlFor="mk-name">Pertanyaan market (1–64 byte)</label>
          <input
            id="mk-name"
            type="text"
            value={name}
            maxLength={64}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label>Durasi</label>
          <div className="preset-row">
            {DURATION_PRESETS.map((p) => (
              <button
                key={p.secs}
                type="button"
                className={customDuration === "" && durationSecs === p.secs ? "active" : ""}
                onClick={() => {
                  setDurationSecs(p.secs);
                  setCustomDuration("");
                }}
              >
                {p.label}
              </button>
            ))}
            <input
              type="number"
              min={MIN_DURATION_SECS}
              placeholder="Kustom (detik)"
              value={customDuration}
              aria-label="Durasi kustom dalam detik"
              onChange={(e) => setCustomDuration(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="mk-price">Harga awal YES (%)</label>
          <input
            id="mk-price"
            type="number"
            min={1}
            max={99}
            value={pricePct}
            onChange={(e) => setPricePct(Number(e.target.value))}
          />
        </div>

        <div>
          <label htmlFor="mk-deposit">Deposit likuiditas awal (mUSDC)</label>
          <input
            id="mk-deposit"
            type="number"
            min={1}
            step={1}
            value={deposit}
            onChange={(e) => setDeposit(Number(e.target.value))}
          />
        </div>

        <button type="button" className="primary" disabled={busy || !client} onClick={() => void submit()}>
          {busy ? "Membuat market…" : "Buat market"}
        </button>
      </div>

      {error ? <p className="error">{error}</p> : null}
      {result ? (
        <p className="success">
          Market dibuat! PDA: <code>{result.marketPda}</code> · sig:{" "}
          <a
            href={`https://solscan.io/tx/${result.signature}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
          >
            {result.signature.slice(0, 12)}…
          </a>{" "}
          ·{" "}
          <a href={`${REFERENCE_APP_URL}/market/${result.marketPda}`} target="_blank" rel="noreferrer">
            buka di reference app
          </a>
        </p>
      ) : null}
    </section>
  );
}
