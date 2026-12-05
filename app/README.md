# Kilat Market — Frontend (Vite + React + TypeScript)

Devnet ONLY. Bukan uang asli. Program pm-AMM
`GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`, mUSDC
`3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ`, RPC
`https://api.devnet.solana.com`.

## Cara menjalankan

```bash
cd ~/workspace/solana-kilat-market/app
npm install   # sekali saja (sudah dilakukan 30 Nov 2026: 149 paket)
npm run dev   # http://localhost:5173/
npm run build # tsc + vite build -> dist/
npm run preview
```

## Yang sudah terverifikasi (30 Nov 2026)

- `npm install` ✅ — 149 paket, satu copy `@solana/web3.js@1.99.0`
  (terverifikasi `npm ls @solana/web3.js`: semua dep deduped ke 1.99.0).
- `npm run build` ✅ — `tsc && vite build` lolos, `dist/` terbuat (700K).
  Satu-satunya warning: chunk JS 672 kB (melebihi 500 kB) — wajar untuk
  lib Solana, bukan error. Code-splitting bisa dilakukan nanti.
- `npm run dev` ✅ — Vite ready 2,3 detik, `curl http://localhost:5173/` → 200.
- Satu perbaikan saat build: `bs58@4.0.1` tidak membawa type TS
  (`TS7016`) dan `@types/bs58@5` hanya stub. Diperbaiki dengan upgrade ke
  `bs58@6.0.0` (membawa type sendiri, default export sama) + hapus stub.

## Fitur v1

- **Burner wallet otomatis** (`src/lib/burner.ts` + `useBurnerWallet.ts`,
  disalin dari kit resmi pm-AMM; storage key diganti ke
  `kilat-market-burner` supaya tidak berbagi wallet dengan reference app).
  Visitor dapat wallet di browser + didanai faucet 1.000 mUSDC + 0,02 SOL,
  trade 1 tap tanpa popup. WalletBar menampilkan saldo, status, tombol
  salin alamat/kunci, danai lagi, dan wallet baru. Peringatan tampil kalau
  SOL &lt; 0,003 (faucet pra-hackathon memberi 0 SOL).
- **Daftar market**: `fetchAllMarkets(443)` sekali per 20 detik, dijeda saat
  tab tersembunyi (RPC devnet rate-limit 429). Filter Aktif / Selesai /
  Semua (filter `endTs`/`resolved`). Nama, harga YES % (dari reserve
  on-chain via `marketState`), waktu sisa, status.
- **Empty state jujur**: registry market Kilat (`src/lib/kilatMarkets.ts`)
  saat ini KOSONG — market pertama masih BLOCKED (wallet builder 0 SOL).
  UI menjelaskan alasannya + tautan ke reference app dan faucet.solana.com.
  **Tidak ada market mock**: daftar di bawahnya adalah market devnet
  sungguhan dari program pm-AMM (diberi label KILAT hanya kalau PDA-nya ada
  di registry; sisanya dilabeli jelas "market devnet lain, bukan Kilat").
- **Trade YES/NO**: quote via `quoteSwap` + `minOutput` dari
  `src/lib/pm-amm-helpers.ts` (disalin verbatim dari kit — JANGAN hand-roll,
  risiko `SlippageExceeded`). Jumlah default 5 mUSDC, ada panel konfirmasi
  (bayar / terima ± / fee) sebelum swap dikirim.
- **Buat market**: form nama (validasi 1–64 byte UTF-8), durasi (preset
  1 jam / 1 hari / 7 hari / kustom, min 300 dtk), harga awal 1–99%,
  deposit likuiditas. Memanggil `send.createMarket`. Error ditampilkan
  apa adanya; kalau gagal karena SOL kurang, UI menjelaskan burner hanya
  0,02 SOL vs ~0,04 SOL yang dibutuhkan.
- **Posisi & claim**: saldo token YES/NO user per market, tombol
  `claimWinnings` kalau market resolved dan user menang, tombol redeem
  pasangan YES+NO (`redeemPair`) kalau memegang keduanya.
- **Grup multi-outcome** (`KILAT_GROUPS` di-wire ke `App.tsx`, 30 Nov
  2026, tes e2e): section "Grup multi-outcome" menampilkan G1 Inter vs
  Genoa — 3 legs dengan harga tiap leg (dari chain), trade per leg via
  `MarketCard` yang sama, status grup, dan link Solscan grup.
  `npm run build` setelah wiring: PASS (tsc + vite, 25,7 dtk).
- **Polyfill Buffer benar**: `src/polyfills.ts` diimpor pertama di
  `main.tsx`, lalu `App` dimuat dinamis — sesuai gotcha hackathon.md §6.

## Yang BELUM bisa dites end-to-end (menunggu market pertama live)

1. **Trade/claim di market Kilat sendiri** — belum ada market Kilat di
   chain (registry kosong). Alur trade/claim baru bisa dites di market
   devnet lain yang masih aktif, atau setelah `create-kilat-market.cjs`
   sukses dan PDA-nya dimasukkan ke `src/lib/kilatMarkets.ts`.
2. **Buat market dari UI** — form sudah lengkap, tapi wallet burner hanya
   0,02 SOL dan membuat market butuh ~0,04 SOL, jadi kemungkinan besar
   gagal dengan pesan kehabisan SOL sampai ada SOL dari faucet hackathon
   (1 Des) atau builder wallet diisi. Buat market tetap dari builder
   wallet lewat `quickstart-test/create-kilat-market.cjs`.
3. **`client.send.*` di VM ini** — `sendAndConfirm` memakai websocket
   devnet yang rusak di VM ini (lihat `../SETUP_LOG.md` §3: timeout 30 dtk
   padahal tx landed). Di browser user kemungkinan normal, tapi kalau
   muncul `TransactionExpiredTimeoutError`, UI sudah menampilkan panduan
   untuk cek Solscan — tx mungkin sudah masuk. Kalau ini terbukti
   menghambat di browser juga, langkah berikut adalah mengganti `send.*`
   dengan `ix.*` + `sendRawTransaction` + polling HTTPS (pola yang sama
   dengan `create-kilat-market.cjs`).
4. **Durasi minimum 300 detik GAGAL saat dieksekusi** (tes e2e 30 Nov
   2026: `InvalidDuration` 6012 — program memvalidasi SISA durasi saat
   eksekusi, dan lag membangun ix + blockhash + simulasi ~15–20 detik
   membuat sisa < 300 detik; 360 detik adalah siklus terpendek yang
   jalan). `CreateMarketForm` harus menghitung `endTs` saat submit
   (bukan saat form dibuka) dan memberi buffer di atas 300 detik.
4. **Faucet SOL burner** — faucet pm-AMM pra-hackathon memberi 0 SOL.
   Drip SOL "selama hackathon" baru diharapkan aktif 1 Des. Sampai ada
   SOL, trade pertama dari burner wallet baru bisa gagal karena fee.

## Struktur

```
app/
├── package.json / vite.config.ts / tsconfig.json / index.html
└── src/
    ├── main.tsx            # polyfills dulu, lalu import App dinamis
    ├── polyfills.ts        # Buffer
    ├── App.tsx             # daftar market, tab, polling, empty state Kilat
    ├── index.css           # mobile-first, Bahasa Indonesia
    ├── lib/
    │   ├── constants.ts        # RPC, program, mint, preset
    │   ├── burner.ts           # kit burner (storage key: kilat-market-burner)
    │   ├── useBurnerWallet.ts  # hook + fundAgain()
    │   ├── pm-amm-helpers.ts   # quoteSwap/minOutput/marketState (verbatim kit)
    │   ├── kilatMarkets.ts     # registry PDA Kilat (MASIH KOSONG)
    │   └── markets.ts          # toListedMarket, fetchPosition, Solscan URL
    └── components/
        ├── WalletBar.tsx       # saldo/status/tombol wallet
        ├── MarketCard.tsx      # harga, trade+konfirmasi, posisi, claim, redeem
        └── CreateMarketForm.tsx
```
