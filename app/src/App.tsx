import { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Connection } from "@solana/web3.js";
import { PmAmmClient } from "@pm-amm/sdk";
import "./index.css";
import { useBurnerWallet } from "./lib/useBurnerWallet";
import { KILAT_GROUPS, KILAT_MARKETS } from "./lib/kilatMarkets";
import { toListedMarket, type ListedMarket } from "./lib/markets";
import {
  DEVNET_RPC,
  FAUCET_SOL_URL,
  HACKATHON_URL,
  MARKETS_POLL_MS,
  MUSDC_MINT,
  PROGRAM_ID,
  REFERENCE_APP_URL,
} from "./lib/constants";
import { WalletBar } from "./components/WalletBar";
import { MarketCard } from "./components/MarketCard";
import { CreateMarketForm } from "./components/CreateMarketForm";

type Tab = "aktif" | "selesai" | "semua";

const BUILDER_PUBKEY = "ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY";

function isKilat(pda: string): boolean {
  return KILAT_MARKETS.some((k) => k.pda === pda);
}

function App() {
  const burner = useBurnerWallet({ storageKey: "kilat-market-burner" });
  const { client, connection, publicKey, refresh } = burner;

  // Client read-only untuk daftar market — tetap jalan walau wallet belum siap.
  const readOnly = useMemo(
    () => PmAmmClient.readOnly(new Connection(DEVNET_RPC, "confirmed"), PROGRAM_ID, MUSDC_MINT),
    [],
  );

  const [markets, setMarkets] = useState<ListedMarket[]>([]);
  const [loadingMarkets, setLoadingMarkets] = useState(true);
  const [marketsError, setMarketsError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [tab, setTab] = useState<Tab>("aktif");

  const loadMarkets = useCallback(async () => {
    try {
      // fetchAllMarkets(443): satu panggilan RPC untuk semua market (kit §6).
      const all = await readOnly.fetchAllMarkets(443);
      const listed = all
        .map(({ publicKey: pda, account }) => toListedMarket(pda, account))
        .sort((a, b) => a.endTs - b.endTs);
      setMarkets(listed);
      setMarketsError(null);
      setLastUpdated(new Date());
    } catch (e) {
      setMarketsError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingMarkets(false);
    }
  }, [readOnly]);

  // Muat awal + polling ≥20 detik, dijeda saat tab tidak terlihat (kit §6: RPC 429).
  useEffect(() => {
    void loadMarkets();
    const id = window.setInterval(() => {
      if (document.visibilityState !== "hidden") void loadMarkets();
    }, MARKETS_POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void loadMarkets();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadMarkets]);

  const refreshAll = useCallback(() => {
    void loadMarkets();
    void refresh();
  }, [loadMarkets, refresh]);

  const filtered = markets.filter((m) => {
    if (tab === "aktif") return !m.resolved && !m.expired;
    if (tab === "selesai") return m.resolved || m.expired;
    return true;
  });
  const activeCount = markets.filter((m) => !m.resolved && !m.expired).length;

  return (
    <div className="app">
      <header>
        <span className="badge">DEVNET ONLY · bukan uang asli</span>
        <h1>⚡ Kilat Market</h1>
        <p className="tagline">
          Prediction market YES/NO resolusi cepat (1 jam / 1 hari) di atas pm-AMM — Solana
          Perps &amp; Prediction Markets Hackathon.
        </p>
      </header>

      <WalletBar burner={burner} />

      {KILAT_MARKETS.length === 0 ? (
        <section className="card" aria-label="Status market Kilat">
          <h2>Market Kilat pertama: belum live</h2>
          <p>
            Ini <b>bukan</b> error aplikasi — market pertama memang belum dibuat. Wallet builder
            Kilat (<code>{BUILDER_PUBKEY.slice(0, 8)}…</code>) saldo{" "}
            <b>0 devnet SOL</b> (terverifikasi 30 Nov 2026), sedangkan membuat satu market butuh
            ~0,05 SOL untuk fee/rent. Faucet pm-AMM memberi 1.000 mUSDC tapi 0 SOL, dan airdrop
            SOL RPC publik ditutup (410 Gone).
          </p>
          <p className="muted">
            Yang bisa dilakukan sekarang: trade di market devnet lain di bawah ini untuk menguji
            alur trade/claim, atau bantu isi SOL builder lewat{" "}
            <a href={FAUCET_SOL_URL} target="_blank" rel="noreferrer">
              faucet.solana.com
            </a>{" "}
            (paste pubkey builder di atas). Setelah SOL ada, jalankan{" "}
            <code>node create-kilat-market.cjs</code> di <code>quickstart-test/</code> — market
            “Will BTC rise in the next hour?” langsung muncul di sini dengan label KILAT.
          </p>
          <p>
            <a href={REFERENCE_APP_URL} target="_blank" rel="noreferrer">
              Buka reference app pm-AMM (devnet) →
            </a>
          </p>
        </section>
      ) : null}

      <section aria-label="Daftar market">
        <h2>
          Market di devnet {markets.length > 0 ? `(${activeCount} aktif)` : ""}
        </h2>
        <div className="tabs" role="tablist" aria-label="Filter market">
          <button type="button" className={tab === "aktif" ? "active" : ""} onClick={() => setTab("aktif")}>
            Aktif
          </button>
          <button type="button" className={tab === "selesai" ? "active" : ""} onClick={() => setTab("selesai")}>
            Selesai
          </button>
          <button type="button" className={tab === "semua" ? "active" : ""} onClick={() => setTab("semua")}>
            Semua
          </button>
          <button type="button" className="ghost" onClick={() => void loadMarkets()}>
            Muat ulang
          </button>
        </div>

        {loadingMarkets ? (
          <p className="muted">Memuat market dari devnet…</p>
        ) : marketsError ? (
          <p className="error">
            Gagal memuat market: {marketsError} (RPC devnet publik sering 429 — coba “Muat ulang”
            beberapa detik lagi.)
          </p>
        ) : filtered.length === 0 ? (
          <div className="card">
            <h3>Tidak ada market {tab === "aktif" ? "aktif" : tab === "selesai" ? "selesai" : ""} saat ini</h3>
            <p className="muted">
              {tab === "aktif"
                ? "Belum ada market Kilat yang live dan tidak ada market devnet lain yang masih aktif. " +
                  "Buat market pertama lewat form di bawah, atau coba market di reference app."
                : "Tidak ada market pada filter ini. Coba tab lain."}{" "}
              <a href={REFERENCE_APP_URL} target="_blank" rel="noreferrer">
                pm-amm-devnet.vercel.app
              </a>
            </p>
          </div>
        ) : (
          <>
            <p className="small muted">
              Market di bawah ini adalah market yang ada di program pm-AMM devnet. Yang berlabel{" "}
              <b>KILAT</b> adalah market resmi Kilat Market; yang tanpa label adalah market devnet
              lain (bukan Kilat) — tetap bisa di-trade untuk menguji aplikasi. Ini{" "}
              <b>bukan data mock</b>: harga dan status dibaca langsung dari chain.
            </p>
            {filtered.map((m) => (
              <div key={m.pda.toBase58()}>
                {isKilat(m.pda.toBase58()) ? <span className="badge">⚡ KILAT</span> : null}
                <MarketCard
                  market={m}
                  client={client}
                  connection={connection}
                  owner={publicKey}
                  onTradeDone={refreshAll}
                />
              </div>
            ))}
          </>
        )}
        {lastUpdated ? (
          <p className="small muted">
            Terakhir diperbarui: {lastUpdated.toLocaleTimeString("id-ID")} (otomatis tiap 20 detik)
          </p>
        ) : null}
      </section>

      <CreateMarketForm client={client} onCreated={refreshAll} />

      <section aria-label="Grup multi-outcome Kilat">
        <h2>Grup multi-outcome ⚽</h2>
        <p className="small muted">
          Satu pertandingan, beberapa outcome — tiap leg adalah satu market binary di
          program pm-AMM. Harga tiap leg dibaca langsung dari chain; trade per leg
          sama seperti market biasa.
        </p>
        {KILAT_GROUPS.map((g) => {
          const legs = g.legs.map((leg) => ({
            leg,
            market: markets.find((m) => m.pda.toBase58() === leg.marketPda),
          }));
          const anyResolved = legs.some((l) => l.market?.resolved);
          const allExpired = legs.every((l) => l.market && (l.market.expired || l.market.resolved));
          return (
            <div key={g.groupPda} className="card">
              <div className="market-head">
                <h3>⚡ KILAT · {g.name}</h3>
                <span className="badge">GRUP</span>
              </div>
              <p className="market-meta">
                {anyResolved
                  ? "Grup selesai — lihat pemenang tiap leg di bawah"
                  : allExpired
                    ? "Berakhir — menunggu resolusi creator"
                    : "Aktif"}{" "}
                ·{" "}
                <a
                  href={`https://solscan.io/account/${g.groupPda}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Solscan grup
                </a>
              </p>
              {legs.map(({ leg, market }) => (
                <div key={leg.marketPda}>
                  <p className="small">
                    <b>Leg {leg.legIndex}: {leg.legName}</b>{" "}
                    {market ? `— ${market.yesPct.toFixed(1)}% YES` : "— belum termuat dari chain"}
                  </p>
                  {market ? (
                    <MarketCard
                      market={market}
                      client={client}
                      connection={connection}
                      owner={publicKey}
                      onTradeDone={refreshAll}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          );
        })}
      </section>

      <footer>
        <p>
          Devnet only — program <code>GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y</code>,
          mUSDC <code>3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ</code>. pm-AMM belum
          diaudit, resolusi market masih manual oleh creator. Jangan kirim dana asli.
        </p>
        <p>
          <a href={HACKATHON_URL} target="_blank" rel="noreferrer">
            Halaman hackathon
          </a>{" "}
          ·{" "}
          <a href={REFERENCE_APP_URL} target="_blank" rel="noreferrer">
            Reference app
          </a>{" "}
          · Harga YES dihitung dari reserve on-chain (helper pm-AMM), fee swap 2%.
        </p>
      </footer>
    </div>
  );
}

export function mount() {
  const root = document.getElementById("root");
  if (!root) throw new Error("Elemen #root tidak ditemukan di index.html");
  createRoot(root).render(<App />);
}

export default App;
