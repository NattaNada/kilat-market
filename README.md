# Kilat Market — Solana Perps & Prediction Markets Hackathon

> **Status 30 Nov 2026 ~13:05 WIB: 3 market binary + 1 grup bola LIVE di devnet ✅.**
> M1 BTC 1 jam (12:52 WIB) · M2 SOL 1 jam (~13:01 WIB) · M3 BTC close > $61.000 (berakhir 1 Des 07:00 WIB) · G1 Inter vs Genoa, Coppa Italia 1 Des 20:00 UTC.
> Saldo builder: 9,7721 SOL · 775,15 mUSDC. Resolusi: lihat `RESOLVER.md` (manual, builder = authority; M1 di-resolve setelah 13:52 WIB, hanya kalau naik/turun BTC terverifikasi 2 sumber).
> Devnet ONLY. No mainnet, no real money, no mainnet keys anywhere in this repo.

## Konsep

**Kilat Market** — prediction market binary YES/NO dengan resolusi cepat (1 jam / 1 hari) di atas **pm-AMM** (Paradigm pm-AMM di Solana, program `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`).

Kenapa kilat, kenapa pm-AMM:
- Market 1 jam = orang trade berkali-kali = traction (user, trade, volume, fee) — metrik berbobot terbesar di bounty PREDICT Spark $1.000.
- Model pm-AMM memang dirancang untuk aset seperti ini: harga = probabilitas skor (harga minus strike) yang bergerak random-walk. Market harga BTC/SOL adalah fit paling murni.
- Resolusi manual oleh creator hari ini; rencana oracle Pyth untuk "SOL > $X per tanggal" (ide resmi dari kit).

Dua jenis market:
1. **Harga crypto (binary)** — "Will BTC rise in the next hour?", "Will SOL close above $130 tomorrow?" — durasi 3600 s / 86400 s, seed 50%.
2. **Bola (multi-outcome)** — `flows.createGroup` 2–32 legs, mis. menang / seri / kalah. Tahap berikutnya (Day 3–4).

Yang TIDAK dibangun: perps beneran (likuidasi, margin, oracle real-time) — terlalu berat untuk 1 minggu dan terlalu berisiko tanpa audit. Fokus satu produk prediction market yang jalan end-to-end, kualitas di atas volume.

## Arsitektur (rencana)

```
User (browser, tanpa install wallet)
  └─ Burner wallet (kit/burner.ts + useBurnerWallet.ts)
       → didanai otomatis faucet 1.000 mUSDC + 0,02 SOL
       → trade 1 tap via @pm-amm/sdk
  └─ atau Phantom devnet

Builder wallet (quickstart-test/devnet-wallet.json, devnet only)
  └─ bikin market (create-kilat-market.cjs), resolve manual

Frontend (besok, Day 1): Vite + React + @pm-amm/sdk — ✅ SELESAI 30 Nov 2026 (lihat `app/README.md`):
  ├─ daftar market (fetchMarkets, filter endTs/resolved)
  ├─ trade YES/NO — quote via kit/pm-amm-helpers.ts (quoteSwap, JANGAN hand-roll)
  ├─ claim winnings (1 mUSDC per winning token)
  └─ dashboard LP (deposit/withdraw liquidity)
```
└── app/                       # frontend Vite + React + TS (Day 1, build ✅)
    ├── README.md              # cara jalanin + yang belum bisa dites
    ├── package.json / vite.config.ts / tsconfig.json / index.html
    ├── dist/                  # hasil `npm run build` (700K)
    └── src/
        ├── main.tsx / polyfills.ts / App.tsx / index.css
        ├── lib/ (burner, useBurnerWallet, pm-amm-helpers, kilatMarkets, markets)
        └── components/ (WalletBar, MarketCard, CreateMarketForm)

## Struktur repo

```
solana-kilat-market/
├── README.md                  # file ini
├── SETUP_LOG.md               # bukti verifikasi Day 0 (pubkey, tx, saldo, error)
├── kit/
│   ├── hackathon.md           # kit resmi pm-AMM (dibaca penuh)
│   ├── burner.ts              # burner wallet (devnet only)
│   ├── useBurnerWallet.ts     # React hook burner wallet
│   ├── burner-README.md       # panduan burner wallet
│   └── pm-amm-helpers.ts      # quoteSwap/minOutput/fetchMarkets — WAJIB dipakai
└── quickstart-test/
    ├── index.cjs              # quickstart resmi (canonical pattern)
    ├── package.json / package-lock.json
    ├── node_modules/          # @pm-amm/sdk, web3.js, anchor, spl-token
    ├── devnet-wallet.json     # ⚠️ SECRET KEY builder wallet — devnet only, chmod 600,
    │                          #    JANGAN pernah dipakai di mainnet / di-commit
    ├── airdrop-sol.cjs        # airdrop SOL via HTTP polling (workaround ws rusak)
    └── create-kilat-market.cjs# bikin market Kilat + beli YES, HTTP-only
                               # (jalan setelah wallet punya ≥0,05 devnet SOL)
```

## Timeline 1–7 Des 2026

| Hari | Rencana |
|---|---|
| Day 0 — 30 Nov | Setup + market pertama live di devnet (⏳ tertahan 0 SOL, lihat SETUP_LOG.md) |
| Day 1 — 1 Des | Frontend Vite + burner wallet + daftar market |
| Day 2–3 — 2–3 Des | Trading YES/NO, bikin market, claim winnings |
| Day 4 — 4 Des | Resolusi harga (Pyth) + multi-outcome bola |
| Day 5 — 5 Des | Tester real user (devnet gratis), dashboard LP |
| Day 6 — 6 Des | Polish, video demo, README submission |
| Day 7 — 7 Des | Submit — preview dulu ke user sebelum submit |

## Gotcha yang sudah terverifikasi (bukan teori)

1. **Websocket devnet RUSAK di VM ini.** `wss://api.devnet.solana.com` gagal TLS (`ws error: write EPROTO ... wrong version number`). Akibatnya `Connection.confirmTransaction` / `provider.sendAndConfirm` timeout 30 dtk **padahal tx-nya sudah landed**. Buktinya: faucet tx `3Hhwgks9...` berstatus `finalized/Ok` padahal quickstart mengira gagal. → Semua script Kilat Market memakai `sendRawTransaction` + polling `getSignatureStatuses` via HTTPS. Jangan pakai `send.*` SDK apa adanya di VM ini.
2. **Faucet pm-AMM memberi 1.000 mUSDC tapi 0 SOL** (sebelum hackathon mulai; drip SOL mungkin baru aktif 1 Des). Limit 1 klaim/jam/wallet.
3. **Airdrop SOL RPC publik TUTUP di devnet** — `410 Gone: "The RPC faucet is closed on this cluster. Request test SOL at https://faucet.solana.com"`. Satu-satunya jalan headless tertutup; butuh browser (faucet.solana.com) atau minta ke organiser.
4. **Units:** `send.*` human units, KECUALI `send.swap`/`redeemPair` raw 6dp; `ix.*` selalu raw. Quote HARUS via `pm-amm-helpers.ts` (`quoteSwap` + `minOutput` 1% slippage) — hand-roll quote gagal `SlippageExceeded (6007)` karena reserve usang vs `lastAccrualTs`.
5. **Node + ESM:** `@anchor-lang/core` CJS → pakai `require()` `.cjs`, jangan ESM mentah (error `BN`).
6. **Durasi market ≥ 300 s; resolusi manual** oleh creator setelah `endTs` (`resolveMarket(market, "yes"|"no")`). Tidak ada oracle bawaan.
7. **Faucet limit 1/jam/wallet; jangan loop** saat 429 — tunggu sesuai pesan error.

## Keamanan

- Satu builder wallet devnet saja. Tidak ada wallet palsu untuk fake traction.
- Secret key hanya di `quickstart-test/devnet-wallet.json` (chmod 600), tidak pernah ditulis di log/chat/commit.
- Jangan pernah paste mainnet secret key di mana pun. Program ID sama di devnet & mainnet — selalu cek mint mUSDC devnet `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ` + RPC devnet sebelum kirim apa pun.

## Link

- Hackathon: https://hackathons.solana.com/hackathons/perps-and-prediction-markets
- pm-AMM docs: https://predict-pm-amm.dev — kit: https://predict-pm-amm.dev/hackathon.md
- Reference app (devnet): https://pm-amm-devnet.vercel.app
- Telegram support: @mathis_btc
