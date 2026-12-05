# SUBMISSION DRAFT — Kilat Market (DRAF SAJA, BELUM SUBMIT)

> **Status: DRAF untuk preview user — 30 Nov 2026 ~13:19 WIB.**
> JANGAN submit, JANGAN deploy, JANGAN buat repo publik, JANGAN posting dari dokumen ini.
> Semua angka di bawah diambil dari `SETUP_LOG.md`, `E2E_TEST_LOG.md`,
> `RESOLUTION_LOG.md`, dan `RESOLVER.md` — tidak ada angka traction yang dikarang.
> Kalau ada bagian bertanda **[TODO]**, artinya belum siap dan harus diselesaikan
> sebelum submit (lihat checklist di §9).

---

## 1. Judul & tagline

**Judul:** Kilat Market

**Tagline (1 kalimat):** Prediction market YES/NO beresolusi 1 jam di atas pm-AMM — buka link, wallet otomatis terisi, trade dalam 1 tap, tanpa uang beneran (devnet).

---

## 2. Deskripsi produk

**Kilat Market** adalah prediction market binary YES/NO dengan resolusi cepat
(1 jam / 1 hari) yang dibangun di atas **pm-AMM** — AMM prediksi open-source
di Solana (program `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`).

Dua jenis market yang sudah jalan di devnet:

1. **Harga crypto (binary)** — "Will BTC rise in the next hour?",
   "Will SOL rise in the next hour?", "Will BTC close above $61,000 tomorrow?"
   Durasi 3.600 detik / 86.400 detik, seed 50%.
2. **Bola (multi-outcome)** — grup 3 legs "Inter vs Genoa — Coppa Italia"
   (Inter win / Draw / Genoa win), dibuat lewat `flows.createGroup`.

Yang sengaja **TIDAK** dibangun: perps beneran (likuidasi, margin,
oracle real-time). Terlalu berat untuk 1 minggu dan terlalu berisiko tanpa
audit. Fokus: satu produk prediction market yang jalan end-to-end,
kualitas di atas volume.

**Cara pakai (pengguna akhir):**
1. Buka link app (devnet).
2. Burner wallet dibuat otomatis di browser dan didanai faucet
   1.000 mUSDC + 0,02 SOL — tidak perlu install wallet, tidak perlu
   ganti network, tidak ada popup.
3. Pilih market, trade YES atau NO (default 5 mUSDC), konfirmasi quote,
   lalu claim winnings (1 mUSDC per winning token) setelah market
   di-resolve.

**Stack:** Vite + React + TypeScript, `@pm-amm/sdk`, `@solana/web3.js`,
burner wallet kit resmi pm-AMM, quote via `pm-amm-helpers.ts`
(`quoteSwap` + `minOutput`, jangan hand-roll).

---

## 3. Kenapa pm-AMM (bukan order book / LMSR / constant-product)

Ini bagian yang diminta juri bounty PREDICT Spark: tunjukkan kita paham
teknologinya dan kenapa pm-AMM lebih cocok untuk produk ini.

- **Order book** butuh market maker aktif di setiap market. Market 1 jam
  yang lahir dan mati setiap jam tidak akan pernah punya order book yang
  dalam — spread melebar, trade kecil tidak terisi. pm-AMM memberi
  likuiditas otomatis dari detik pertama market dibuat.
- **Constant-product AMM (Uniswap-style) dan LMSR** menyediakan likuiditas
  yang tidak cocok dengan perilaku outcome token: token yang membayar
  $1 jika event terjadi dan $0 jika tidak, menjadi makin volatil saat
  harga mendekati 50% dan saat deadline mendekat. LP di AMM generik
  berdarah tidak merata dan praktis dijamin kehilangan segalanya saat
  expiry (Paradigm, Moallemi & Robinson, Nov 2024).
- **pm-AMM adalah uniform AMM:** expected loss-vs-rebalancing (LVR)
  adalah fraksi konstan dari nilai pool, berapa pun harganya. Likuiditas
  terkonsentrasi di sekitar 50% dan ditarik di ekstrem — tepat di tempat
  AMM generik paling banyak rugi. Versi **dynamic** pm-AMM menarik
  likuiditas seiring `√(T − t)` mendekati expiry, sehingga expected pool
  value turun linear dan LP berakhir dengan sekitar setengah kekayaan
  awal dalam ekspektasi, bukan kehilangan semuanya.
- **Kenapa ini penting untuk Kilat Market:** market kami berumur 1 jam,
  seed di 50%, dan volatilitasnya justru paling tinggi di dekat expiry —
  persis rezim tempat pm-AMM unggul. Market harga BTC/SOL adalah fit
  paling murni untuk model ini: harga minus strike berperilaku seperti
  random walk (Gaussian score dynamics), yang menjadi asumsi model pm-AMM.
- **Fee yang kembali ke creator:** swap fee 2% di kaki USDC, dibagi
  50% protokol / 50% market creator. Ini membuat model bisnis market
  kilat masuk akal: creator yang membawa pengguna dibayar dari fee,
  bukan dari mengalahkan penggunanya.

Sumber: https://predict-pm-amm.dev (§1–§2, §7) dan paper Paradigm
"pm-AMM: A Uniform AMM for Prediction Markets" (2024).

---

## 4. Link

| Item | Link / status |
|---|---|
| Hackathon | https://hackathons.solana.com/hackathons/perps-and-prediction-markets |
| Repo | **BLOKIR (2 Des 19:52 WIB) — pembuatan repo gagal 403 `Resource not accessible by integration` (token GitHub App Muse tidak punya izin buat repo). Lokal SIAP: `git init`, commit `a50def9` (50 file), `.gitignore` dibuat sebelum `git add`, `git ls-files` memastikan `quickstart-test/devnet-wallet.json` TIDAK ter-track, grep secret lolos. Lanjutan: user buat repo kosong `kilat-market` (Public) dari browser, lalu push snapshot via konektor `push-files`. Catatan: 5 file baru muncul setelah commit (`TRACTION_KIT_FRESH.md`, `app/vercel.json`, `kilat-market-4/5.json`, `verify-fresh-markets.cjs`, `kilat-market-demo.mp4`) — staging + scan secret ulang sebelum push final. |
| App (deploy) | **BLOKIR (2 Des 19:52 WIB) — Vercel belum terhubung.** `/opt/hatch/bin/vercel` di VM ini wrapper MCP (bukan CLI klasik), `status` = `not_connected`, tidak ada token. Butuh user OAuth di https://agent.meta.ai/connectors/connect/vercel, lalu deploy via MCP `create_deployment` dari `app/dist/`. Persiapan selesai: build lolos (5,7 dtk), `vercel.json` SPA fallback ditambahkan, `dist/` bersih dari secret. Fallback: GitHub Pages setelah repo publik jadi. |
| Reference app pm-AMM (devnet) | https://pm-amm-devnet.vercel.app |
| pm-AMM docs / kit | https://predict-pm-amm.dev — https://predict-pm-amm.dev/hackathon.md |

### Market live di devnet (30 Nov 2026 ~13:19 WIB)

Semua market di bawah ini di program pm-AMM
`GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`, collateral mUSDC
`3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ`, RPC devnet.

| Market | Pertanyaan | PDA | Link app | Explorer |
|---|---|---|---|---|
| **M1** | Will BTC rise in the next hour? (dibuat 12:52 WIB, berakhir 13:52 WIB) | `9MYoa1AxaJizhfPxdt8AMyZ6MY4BDdRSSTmh8kBKrBUB` | https://pm-amm-devnet.vercel.app/market/45304788791750 | https://solscan.io/account/9MYoa1AxaJizhfPxdt8AMyZ6MY4BDdRSSTmh8kBKrBUB?cluster=devnet |
| **M2** | Will SOL rise in the next hour? (dibuat ~13:01 WIB, berakhir 14:00 WIB) | `BoMP1e7UsFrrVfqnZjU9Ys8VbuzvGm9DPoNU4U3ZMNTi` | https://pm-amm-devnet.vercel.app/market/66596283566285 | https://solscan.io/account/BoMP1e7UsFrrVfqnZjU9Ys8VbuzvGm9DPoNU4U3ZMNTi?cluster=devnet |
| **M3** | Will BTC close above $61,000 tomorrow? (berakhir 1 Des 07:00 WIB) | `8Hm3x6zYmrPCy68pcmNGFjYT4TdtgNrnK7XcA7NKR7JP` | https://pm-amm-devnet.vercel.app/market/116879992506907 | https://solscan.io/account/8Hm3x6zYmrPCy68pcmNGFjYT4TdtgNrnK7XcA7NKR7JP?cluster=devnet |
| **G1** | Inter vs Genoa — Coppa Italia (grup 3 legs: Inter win / Draw / Genoa win; kickoff 1 Des 20:00 UTC, berakhir 1 Des 22:00 UTC) | `AYUZcFGgVpQsXPEKEoXtyhzybc2g7RX6zR3nqWMcgCus` | — (grup; lihat Solscan) | https://solscan.io/account/AYUZcFGgVpQsXPEKEoXtyhzybc2g7RX6zR3nqWMcgCus?cluster=devnet |
| **M4** | Will BTC rise in the next hour? (dibuat 2 Des 19:51 WIB, berakhir 20:51:32 WIB) — FRESH untuk traction | `BthHMcRu3YJ25CMFivoGjmjugnkeGtQnUxfXN7z28QW6` | https://pm-amm-devnet.vercel.app/market/204573343440391 | https://solscan.io/account/BthHMcRu3YJ25CMFivoGjmjugnkeGtQnUxfXN7z28QW6?cluster=devnet |
| **M5** | Will SOL rise in the next hour? (dibuat 2 Des 19:51 WIB, berakhir 20:51:46 WIB) — FRESH untuk traction | `FSndMnFcx3P8idtk72ZRjLWdPVPmERPqsngF5hsjUfbd` | https://pm-amm-devnet.vercel.app/market/103660959909668 | https://solscan.io/account/FSndMnFcx3P8idtk72ZRjLWdPVPmERPqsngF5hsjUfbd?cluster=devnet |

Detail tiap market (marketId, signature create/swap, harga referensi):
lihat `SETUP_LOG.md` §9. Aturan menang + jadwal resolve tiap market:
lihat `RESOLVER.md` §2. **UPDATE 2 Des 2026: semua market SUDAH di-resolve
(verifikasi on-chain, detail di `RESOLUTION_LOG.md`): M1 → NO, M2 → YES
(klaim +9,51 mUSDC), M3 → NO (BTC tutup di bawah $61.000), G1 → leg 0
"Inter win" (Inter menang 1-0, resolve 2 Des 08:05 WIB, sig
`4KyAZmZzMbVVsfnZwPd72ADi5gKoXT9EkAV9nE25EUbvzkVDwT4vYpHAnoHJ5RGXEZbPvmqBMRAwhHbsuLFzuP8j`).
Semua resolve pakai bukti 2 sumber + jendela dispute 1 jam (lihat §8).**

Builder wallet (devnet only, satu-satunya authority):
`ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY`
— saldo terakhir setelah resolve G1 (2 Des 08:05 WIB): **9,7396 SOL · 774,84 mUSDC**.

---

## 5. Bukti end-to-end (30 Nov 2026, 13:18 WIB — PASS penuh)

Siklus lengkap **create → trade YES + NO → resolve → redeemPair →
claimWinnings** diuji pada market TEST berlabel jelas (bukan market nyata),
PDA `Cf6y4qvyNNqpAjphFHt8Hks1pApobgQ8QH2MDnRZm7Hf`
(marketId 230719511323142). Detail lengkap: `E2E_TEST_LOG.md`,
`RESOLUTION_LOG.md`.

| Langkah | Hasil | Signature |
|---|---|---|
| Create market (360 detik, deposit 10 mUSDC, seed 50%) | ✅ PASS | `3PJx7fgZqhBRMpWJMYqGoh6ZqbhWsVwF8g78sC8ex2z1p93ThYXm4HPuXECHh3FVFD13gEETuqYrQ9ychZdc627B` |
| Beli YES 2 mUSDC → 3,700882 YES, harga 55,91% | ✅ PASS | `4KEHog2CHPPaKifs1LxTVuPBv2J9BcAf2KRKC1LCp4ZQXMQzGqnVjG6Gsir3JghmpXSBg5m2NwoozgxH5m5UQ1dM` |
| Beli NO 2 mUSDC → 4,134156 NO, harga 49,26% | ✅ PASS | `poQFQyQ5QZEbYqrasiii5NwgEbxbvaK6jSWtPuC8YZRxFsKJkxZ8MnfG86sZSyaVbzPgifWhCmapSK1km5GyNZZ` |
| Resolve NO menang (2 sumber sepakat BTC turun) | ✅ PASS | `2Lg1nHwwvHzkckiHLLMG2NTrW5RTp7uDGPUDaGnN5MTbFMyiT5TjiEGUUvNu9wpTPSdbuCiRshS2G28iZumB3xbo` — `winningSide` terverifikasi on-chain = 2 |
| redeemPair (3,700882) | ✅ PASS | `U5WQofJ6ecxjNCVABm1hQ4bN6QjGgAbRvY66CKbdPYXJUsUuDSZE6X5YodqawVVXSU9fXBWGPCev25DWaYqqWQY` |
| claimWinnings | ✅ PASS | `P3ECnXzPJXKuv6AbaLXw9NWDZMWmgXA4AfTqrhcNsjXgDedCN2WdbuwGvjATmNYEdvVgdrQnjZ2hv4KoPAMTnnQ` |
| Saldo sesudah | ✅ | mUSDC 761,19 → 765,324156 (delta +4,134156 = persis saldo NO); YES/NO → 0 |

**Bug nyata yang ditemukan & diperbaiki:** durasi 300 detik gagal
`InvalidDuration` (6012) — program memvalidasi sisa durasi saat eksekusi
dan ~15–20 detik habis untuk membangun instruksi + blockhash, sehingga
sisa < 300 detik. Perbaikan: durasi 360 detik + hitung `endTs` sedekat
mungkin dengan pengiriman tx. Percobaan ke-2 langsung PASS. Pelajaran
untuk produk: UI `CreateMarketForm` harus memberi buffer di atas minimum
300 detik.

**Penyimpangan prosedur yang dicatat jujur:** jendela dispute 1 jam
TIDAK dijalankan untuk market TEST ini — satu-satunya trader adalah
builder sendiri, tidak ada pengguna lain yang bisa dirugikan, dan bukti
2 sumber sudah dicatat sebelum resolve. **Untuk market nyata
(M1/M2/M3/G1) jendela dispute WAJIB dijalankan.**

**Belum dites:** claim LP residuals untuk deposit 10 mUSDC builder
(`claimLpResiduals` pasca-resolusi belum diuji — pekerjaan lanjutan,
bukan diklaim PASS).

---

## 6. Status produk saat ini

| Item | Status |
|---|---|
| Frontend `app/` (Vite + React + TS) | ✅ `npm run build` lolos (tsc + vite, ~25,7 detik; warning chunk 674 kB > 500 kB, bukan error); `npm run dev` jalan (http://localhost:5173/) |
| Burner wallet otomatis (1.000 mUSDC + 0,02 SOL) | ✅ di-wire (`src/lib/burner.ts`, `useBurnerWallet.ts`) |
| Daftar market + filter Aktif/Selesai | ✅ (`fetchAllMarkets`, poll 20 detik, jeda saat tab tersembunyi) |
| Trade YES/NO via quote resmi | ✅ (`quoteSwap` + `minOutput`, panel konfirmasi) |
| Buat market dari UI | ✅ form lengkap (validasi 1–64 byte, preset 1 jam/1 hari/7 hari); catatan: burner hanya 0,02 SOL vs ~0,04 SOL yang dibutuhkan untuk create — buat market tetap dari builder wallet via script |
| Posisi & claim (`claimWinnings`, `redeemPair`) | ✅ di-wire |
| Grup multi-outcome G1 di UI | ✅ di-wire ke `App.tsx` (section "Grup multi-outcome", trade per leg) |
| Market live M1/M2/M3/G1 | ✅ 4 market/grup live di devnet (lihat §4) |
| Siklus e2e penuh | ✅ PASS 13:18 WIB (lihat §5) |
| Deploy app ke URL publik | ❌ **BLOKIR 2 Des 19:52 WIB** — Vercel belum terhubung (butuh OAuth user di https://agent.meta.ai/connectors/connect/vercel, lalu deploy via MCP `create_deployment` dari `app/dist/`). Build lolos (5,7 dtk), `vercel.json` SPA fallback siap, `dist/` bersih dari secret. Fallback: GitHub Pages setelah repo jadi. |
| Repo publik | ❌ **BLOKIR 2 Des 20:00 WIB** — pembuatan repo gagal 403 GitHub App (`Resource not accessible by integration`). Lokal siap: commit `a50def9` (50 file), `.gitignore` dibuat sebelum `git add`, `git ls-files` memastikan `devnet-wallet.json` tidak ter-track, grep secret lolos. Lanjutan: user buat repo kosong `kilat-market` (Public) dari browser, lalu push via konektor `push-files` (staging + scan ulang dulu untuk 5 file baru pasca-commit). |
| Video demo | ✅ **SELESAI 2 Des 20:14 WIB** — `kilat-market-demo.mp4`, **63,7 detik**, 1920×1080 30fps, H.264 + AAC, 8,4 MB, VO Bahasa Indonesia (Aria). 7 shot ikut skrip §9; jujur dicatat: shot trade hanya preview quote (tidak ada tx dikirim — M2 sudah resolve), shot claim berupa kartu bukti E2E (market TEST tidak muncul di daftar app karena `fetchAllMarkets` hanya subset), end card tanpa link repo (repo + deploy belum ada). Belum ada link hosting publik — file siap upload manual. |
| Traction real user | ❌ **0 real user sejauh ini** — tapi persiapan selesai 2 Des 19:52 WIB: 2 market FRESH live (M4 BTC + M5 SOL, berakhir 20:51 WIB 2 Des) + materi di `TRACTION_KIT_FRESH.md` (draf X/FB/WA, belum ada yang diposting). Lihat §7. |

**Gotcha yang sudah terverifikasi (bukan teori):** websocket devnet di VM
ini rusak (TLS `EPROTO`), sehingga `sendAndConfirm` timeout walau tx
sudah landed — semua script Kilat memakai `sendRawTransaction` + polling
`getSignatureStatuses` via HTTPS. Faucet pm-AMM memberi 1.000 mUSDC tapi
0 SOL sebelum hackathon; airdrop SOL RPC publik tutup (410 Gone);
faucet.solana.com menolak agen AI — SOL akhirnya didapat dari klaim
manual user. Detail: `SETUP_LOG.md`.

---

## 7. Traction — JUJUR

**Saat ini: 0 real user, 0 trade dari pengguna luar, 0 volume di luar
builder.**

Yang ada di chain hari ini adalah trade builder sendiri:
- M1: beli YES 5 mUSDC → 9,51 YES, harga 53,03%.
- M2: beli YES 5 mUSDC → 9,512016 YES, harga 53,03%.
- M3: beli YES 5 mUSDC → 9,512121 YES, harga 53,02%.
- G1: seed 20 mUSDC/leg (3333 bps/leg).
- Market TEST: YES 2 + NO 2 mUSDC, lalu resolve + claim (lihat §5).
- M4 (fresh, 2 Des 19:51 WIB): seed 50 mUSDC + beli YES 5 mUSDC (bagian dari create, bukan traction).
- M5 (fresh, 2 Des 19:51 WIB): seed 50 mUSDC + beli YES 5 mUSDC (bagian dari create, bukan traction).

Itu **bukan traction** — itu pengujian. Kami tidak mengarang angka
pengguna, tidak membuat wallet palsu, dan tidak melakukan wash trading.
Satu builder wallet saja yang dipakai sejauh ini.

**UPDATE 2 Des 19:52 WIB — persiapan traction selesai:**
- **M4 — "Will BTC rise in the next hour?"**, marketId `204573343440391`,
  PDA `BthHMcRu3YJ25CMFivoGjmjugnkeGtQnUxfXN7z28QW6`, dibuat 19:51:41 WIB,
  berakhir **20:51:32 WIB**; harga referensi $60.048,15 USDT (Binance spot,
  cross-check CoinGecko $59.977). Link:
  https://pm-amm-devnet.vercel.app/market/204573343440391 —
  Solscan: https://solscan.io/account/BthHMcRu3YJ25CMFivoGjmjugnkeGtQnUxfXN7z28QW6?cluster=devnet
- **M5 — "Will SOL rise in the next hour?"**, marketId `103660959909668`,
  PDA `FSndMnFcx3P8idtk72ZRjLWdPVPmERPqsngF5hsjUfbd`, dibuat 19:51:55 WIB,
  berakhir **20:51:46 WIB**; harga referensi $72,43 USDT (Binance spot,
  cross-check CoinGecko $72,37). Link:
  https://pm-amm-devnet.vercel.app/market/103660959909668 —
  Solscan: https://solscan.io/account/FSndMnFcx3P8idtk72ZRjLWdPVPmERPqsngF5hsjUfbd?cluster=devnet
- Kedua market terverifikasi on-chain (`winningSide = 0`, PDA ada, lamports
  1.470.325) dan DIBIARKAN berjalan untuk traction (belum di-resolve).
  Saldo builder sesudah create: 9,680989 SOL · 664,94 mUSDC.
- Materi ajakan siap di `TRACTION_KIT_FRESH.md`: link M4/M5 + cara 3 langkah
  + draf X (ID + Inggris), Facebook, WA — **teks saja, belum ada yang
  diposting**. Link market memakai reference app pm-amm-devnet (URL app
  Kilat sendiri belum ada — placeholder di kit).
- **Deadline posting: sebelum 20:51 WIB 2 Des** — setelah itu market tutup
  dan orang tidak bisa trade lagi. Resolve M4/M5 hanya setelah endTs,
  bandingkan harga Binance spot di endTs vs harga referensi di atas
  (aturan RESOLVER.md §2).

**Rencana traction (5 Des, sesuai timeline):**
- Ajak **10–20 real user** — teman, grup WA, followers X/Facebook —
  untuk trade gratis di devnet (tanpa uang beneran, tanpa install wallet).
- Materi ajakan siap di `TRACTION_KIT.md`: 1 postingan X, 1 postingan
  Facebook, 1 pesan WA (ID + Inggris singkat), semua dengan link market
  + cara 3 langkah + tutorial 30 detik.
- Target yang kami laporkan ke juri nanti adalah angka yang benar-benar
  terjadi di chain (jumlah wallet unik, jumlah trade, volume, fee) —
  bukan proyeksi. Kalau traction real user tidak tercapai, kami akan
  menulis itu apa adanya dan mengandalkan kualitas produk untuk
  main track.

---

## 8. Batasan — jujur ke juri

- **Resolusi manual & terpusat.** Yang membuat market adalah authority-nya;
  hanya authority yang bisa `resolveMarket`. Tidak ada oracle, timelock,
  atau proses dispute on-chain. Mitigasi kami: aturan menang ditulis
  eksplisit per market (`RESOLVER.md`), bukti 2 sumber dicatat SEBELUM
  resolve, jendela dispute sosial 1 jam sebelum tx resolve dikirim,
  dan market yang buktinya tidak cukup dibiarkan unresolved — jangan tebak.
  Rencana lanjutan: adapter oracle Pyth/Switchboard (ide resmi kit §7).
- **Program belum diaudit pihak ketiga.** Math diuji terhadap implementasi
  referensi Python, dan setiap swap dicek solvabilitas on-chain — tapi
  belum ada audit eksternal.
- **Single-key upgrade authority.** Satu key bisa meng-upgrade program;
  belum ada multisig.
- **Devnet only selama hackathon.** Mainnet pm-AMM adalah proof-of-concept
  trust-based yang memegang uang riil — karena itu Kilat Market HANYA
  jalan di devnet. Tidak ada dana pengguna yang dipertaruhkan.
- **Multi-outcome drift.** Probabilitas grup dipaksa berjumlah 1 hanya
  saat seeding dan resolusi; di antaranya diserahkan ke arbitrase.
- **Durasi minimum praktis 360 detik**, bukan 300 detik (lihat §5).

---

## 9. Skrip demo video (60–90 detik)

**Gunakan market TEST yang sudah resolve sebagai contoh claim
(PDA `Cf6y4qvyNNqpAjphFHt8Hks1pApobgQ8QH2MDnRZm7Hf`) — jangan
pakai M1/M2 yang belum resolve untuk shot claim.**

| Detik | Shot | Narasi (ID, santai) |
|---|---|---|
| 0–8 | Buka app Kilat Market (devnet). Tampilkan daftar market M1/M2/M3 + grup G1. | "Ini Kilat Market — prediction market 1 jam di Solana, pakai pm-AMM." |
| 8–18 | Burner wallet: wallet otomatis dibuat, saldo 1.000 mUSDC muncul, tanpa install wallet / tanpa popup. | "Buka link, wallet langsung jadi, gratis. Nggak perlu install apa-apa." |
| 18–35 | Buka M2 "Will SOL rise in the next hour?", harga YES 53%. Beli YES 5 mUSDC, konfirmasi quote, tx terkirim. | "Pilih market, beli YES atau NO. Ini quote-nya dari pm-AMM, bukan tebakan." |
| 35–50 | Buat market baru dari form: nama, durasi 1 jam, harga awal 50%, deposit — tunjukkan market muncul di daftar. | "Bikin market sendiri juga 1 menit. Siapa pun bisa jadi creator." |
| 50–70 | Pindah ke market TEST yang sudah resolve NO: tampilkan `winningSide = NO`, lalu klik Claim — saldo mUSDC bertambah. | "Market selesai, yang benar dapat 1 mUSDC per token. Ini claim-nya, langsung masuk." |
| 70–85 | Tutup: tampilkan link repo + market live + Solscan. | "Semua di devnet, semua bisa dicek di Solscan. Kilat Market — tebak cepat, selesai cepat." |

**Yang harus direkam:** layar app (localhost / URL deploy setelah TODO
selesai) + suara narasi. Durasi target 60–90 detik, bukan video panjang.
**[TODO — video belum direkam.]**

---

## 10. Checklist TODO sebelum submit

- [ ] **Deploy app ke URL publik** — deploy `app/dist/` (mis. Vercel);
  ganti placeholder di §4 dengan URL asli; tes ulang trade dari URL
  publik (bukan localhost). **BLOKIR 2 Des 19:52 WIB: Vercel belum
  terhubung — butuh OAuth user (https://agent.meta.ai/connectors/connect/vercel),
  lalu deploy via MCP `create_deployment`. Build + `vercel.json` siap.**
- [ ] **Repo publik** — buat repo GitHub publik; pastikan
  `quickstart-test/devnet-wallet.json` (secret key) TIDAK ter-commit
  (cek `.gitignore`); README repo = README workspace ini.
  **BLOKIR 2 Des 20:00 WIB: pembuatan repo gagal 403 GitHub App.
  Lokal siap (commit `a50def9`, 50 file, lolos cek secret) — user buat
  repo kosong `kilat-market` (Public) dari browser, lalu push.**
- [x] **Video demo direkam** — ikut skrip §9 (60–90 detik); upload +
  cantumkan link di submission. **SELESAI 2 Des 20:14 WIB:
  `kilat-market-demo.mp4`, 63,7 detik, 1920×1080, VO Aria. Belum ada
  link hosting publik — file siap upload manual.**
- [ ] **M1 resolve + claim** — setelah endTs 13:52 WIB 30 Nov: bukti
  2 sumber (Binance + CoinGecko, harga BTC saat create vs endTs) +
  umumkan hasil + **jendela dispute 1 jam** + kirim `resolveMarket` +
  catat di `RESOLUTION_LOG.md`. (Catatan: harga referensi awal M1 tidak
  dicatat sebagai snapshot di JSON — pakai data historis per jam dari
  sumber yang sama, lihat `RESOLVER.md` §2.)
- [ ] **M2 resolve + claim** — sama, setelah endTs 14:00 WIB 30 Nov
  (harga referensi SOL ~$71,93, Finnhub/Binance).
- [ ] **M3 resolve** — setelah 07:00 WIB 1 Des (daily close BTC vs
  strike $61.000).
- [ ] **G1 resolve** — setelah full-time Inter vs Genoa (1 Des ~21:50 UTC)
  DAN endTs grup 22:00 UTC; sumber Lega Serie A + FBref/Sky Sports.
- [ ] **Traction real user minimal 10 orang** — jalankan `TRACTION_KIT.md`
  (5 Des); catat angka sebenarnya (wallet unik, trade, volume, fee)
  di §7 draf ini sebelum submit. Jangan karang. **Persiapan selesai
  2 Des 19:52 WIB: M4+M5 fresh live s.d. 20:51 WIB 2 Des + materi di
  `TRACTION_KIT_FRESH.md` (belum diposting — user posting sendiri).**
- [ ] **Tes claim LP residuals** — `claimLpResiduals` untuk deposit
  builder di market TEST (belum dites, lihat §5).
- [ ] **Final check submission** — preview draf ini ke user, tunggu
  persetujuan eksplisit, baru submit. Jangan submit diam-diam.

---

## 11. Narasi (untuk form submission — "why does this product matter?")

Prediction market hari ini terjebak di dua ujung: order book yang sepi
untuk market kecil, atau AMM generik yang menghukum LP-nya. Akibatnya
market cepat — "BTC naik 1 jam ke depan?" — hampir tidak pernah ada
yang menyediakan likuiditasnya. Kilat Market memakai pm-AMM, AMM yang
dirancang khusus untuk outcome token, supaya market 1 jam bisa lahir,
di-trade, dan selesai dalam satu jam, dengan likuiditas dari detik
pertama dan tanpa perlu install wallet. Kalau ini jalan, siapa pun bisa
membuat pasar atas apa pun yang bisa diverifikasi — harga, skor bola,
hasil pemilu — dan pasar itu sendiri yang membayar creator-nya lewat fee.
Itu yang kami buktikan di devnet minggu ini: 4 market live, 1 siklus
penuh create → trade → resolve → claim yang terverifikasi on-chain.

---

*Draf ini dibuat 30 Nov 2026 ~13:19 WIB. Status market & saldo mengacu
pada saat itu; perbarui §4/§7 sebelum submit kalau ada market yang
sudah di-resolve atau traction yang sudah masuk.*
