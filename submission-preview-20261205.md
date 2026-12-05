# SUBMISSION PREVIEW — Kilat Market (5 Des 2026, untuk persetujuan user)

> **JANGAN SUBMIT sebelum user menyetujui preview ini.**
> Preview ini dibuat 5 Des 2026 ~19:55 WIB dari `SUBMISSION_DRAFT.md`,
> `RESOLUTION_LOG.md`, dan `RESOLVER.md`. Semua angka bisa dilacak ke
> signature/log — tidak ada yang dikarang.

## Judul & tagline

**Kilat Market** — Prediction market YES/NO beresolusi 1 jam di atas pm-AMM:
buka link, wallet otomatis terisi, trade dalam 1 tap, tanpa uang beneran (devnet).

## Link

| Item | Link / status |
|---|---|
| App (live) | https://kilat-market-nattanada.vercel.app/ — deployment READY, SSO mati (publik, tanpa login wall), bundle `App-B3E9PHgg.js` (sudah termasuk fix burner: konfirmasi funding HTTP-only) |
| Repo (publik) | https://github.com/NattaNada/kilat-market — commit terbaru `4dcdb33` (burner fix); `devnet-wallet.json` tidak ter-commit |
| Video demo | `kilat-market-demo.mp4` — 63,7 detik, 1920×1080, VO Bahasa Indonesia. **Belum ada link publik: file ini masih lokal di workspace, user harus upload sendiri** (mis. YouTube unlisted / upload langsung di form hackathon) sebelum submit. |
| Hackathon | https://hackathons.solana.com/hackathons/perps-and-prediction-markets — Perps & Prediction Markets, deadline 5 Des 2026 |
| Program pm-AMM (devnet) | `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y` · mUSDC `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ` |

## Market yang sudah di-resolve (terverifikasi on-chain)

| Market | Hasil | Bukti + signature |
|---|---|---|
| TEST — "Kilat e2e 5 menit" | **NO** | 2 sumber sepakat BTC turun; resolve `2Lg1nHwwvHzkckiHLLMG2NTrW5RTp7uDGPUDaGnN5MTbFMyiT5TjiEGUUvNu9wpTPSdbuCiRshS2G28iZumB3xbo`; claim +4,134156 mUSDC |
| M1 — "Will BTC rise in the next hour?" | **NO** | BTC turun ~$40–130 (Agyata/Kinzan/CoinGecko); resolve `5DLZwnfKuKqPBvg4KphumLazCNwUw9i4FzfU73KcCaPeo2j4hxMmRnRAQ1cEzEnnxZKsDyeKLZdgg43bmmiRH7RZ` (1 Des 00:45 UTC), `winningSide` = 2 |
| M2 — "Will SOL rise in the next hour?" | **YES** | SOL naik ~+$0,16–0,32 (Kinzan/CoinGecko); resolve `66fmv5moUUUZQzAnubKZ2ivbCC5By13ftkTGJXMNyT9b5tzyt7wvF6tzxjNjeR3RmDm8XXAVwcL9bEEhLR5KWppV` (1 Des 00:45 UTC), `winningSide` = 1; claim +9,512016 mUSDC (`37kLpyzBpjwuiHo4kpSCw1LQToZ1fWMjtFUCrQzZZawdmHob9EnxoZNnHfE9x9MXhvhTXYPjmceHCoRoJtPb6WER`) |
| M3 — "Will BTC close above $61,000 tomorrow?" | **NO** | Daily close Binance $59.612,76 (CoinGecko $59.551,73) < strike $61.000; resolve `2BGNvTkojym1ENvdBNoEzSZePMwvBbEZiG1SNMKSEwEAeecs8txyUP8ZHVyqYmbV2SxnoCeJ64oPmPoduD7nv4HY` (1 Des 00:45 UTC), `winningSide` = 2 |
| G1 — "Inter vs Genoa — Coppa Italia" | **Leg 0 "Inter win"** | Inter 1-0 Genoa (Pavard 33', 10+ sumber sepakat); resolveGroup `4KyAZmZzMbVVsfnZwPd72ADi5gKoXT9EkAV9nE25EUbvzkVDwT4vYpHAnoHJ5RGXEZbPvmqBMRAwhHbsuLFzuP8j` (2 Des 08:05 WIB), `winningLeg` = 0 |
| M4 — "Will BTC rise in the next hour?" | **NO (✅ resolve 5 Des 21:54 WIB)** | Binance 13:51 UTC 2 Des O $59.834,60 / C $59.869,07 vs referensi $60.048,15; Coinbase $59.761,73 → $59.795,19; margin ~$180+, semua sumber sepakat TURUN; resolve `3ocwPG4YE4P86EKSRjzvwh1NCzDrZTz8J23E1Phid2jdtkxUNpSBdaga65pBJtHW3Mp4MMppZ7wuNQtyZeUq2y4q`, winningSide 2 terverifikasi; posisi YES builder 9,511978 hangus (sisi kalah) |
| M5 — "Will SOL rise in the next hour?" | **YES, margin tipis (✅ resolve 5 Des 21:54 WIB)** | Binance 13:51 UTC 2 Des O $72,44 / C $72,48 vs referensi $72,43; Coinbase $72,34–72,36 → $72,35–72,40; arah NAIK di semua feed, tidak ada yang TURUN; resolve `7UXKQvEsRLf94H97zWsUD45aFy5sDwJJQA7V2r5DANDzAFCDw1EaWRE6eaUZm24TspbEr7uASeeQq3neTfP58BB`, winningSide 1 terverifikasi; claim +9,512016 mUSDC (`2rToDfLgoiSGY2xBsPJqyCvNdFAX3Ap2GtC3uXh9p65i3RoNvpwDQXDgX1qps7S1XmSZSJmB46PaACrmLCAA4r6Z`) |

Semua resolve memakai bukti 2 sumber + jendela dispute 1 jam, dicatat di
`RESOLUTION_LOG.md` sebelum tx dikirim. Builder wallet (satu-satunya
authority, devnet only): `ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY`.
Saldo builder terverifikasi on-chain setelah resolve M4/M5 + LP claim
(5 Des 21:56 WIB): 9,67942494 SOL · 734,448186 mUSDC (sebelumnya
9,68098389 SOL · 664,936172 mUSDC — net +69,512014 mUSDC dari klaim
M5 + settlement LP G1).

## Traction — JUJUR

**0 real user, 0 trade dari pengguna luar, 0 volume di luar builder.**

Yang ada di chain adalah trade builder sendiri (pengujian, bukan traction):
M1/M2/M3/M4/M5 beli YES 5 mUSDC per market; G1 seed 20 mUSDC/leg; TEST
YES 2 + NO 2 mUSDC. Tidak ada wallet palsu, tidak ada wash trading.
Materi ajakan (`TRACTION_KIT_FRESH.md`) tidak pernah diposting; M4/M5
tutup 2 Des 20:51 WIB tanpa satu pun trade dari luar.

Deposit LP builder yang masih terkunci: **320 mUSDC** (M1–M5 @ 50 +
TEST @ 10 + G1 legs @ 20×3). Tes `claimLpResiduals` disiapkan lewat
script `quickstart-test/claim-lp-residuals.cjs` (HTTP-only) — eksekusi
menunggu (lihat "Yang masih kurang").

## Yang masih kurang sebelum submit

1. **Tx resolve M4 → NO dan M5 → YES — ✅ SELESAI 5 Des 21:54 WIB.**
   M4 resolve sig `3ocwPG4YE4P86EKSRjzvwh1NCzDrZTz8J23E1Phid2jdtkxUNpSBdaga65pBJtHW3Mp4MMppZ7wuNQtyZeUq2y4q`
   (winningSide 2 terverifikasi); M5 resolve sig
   `7UXKQvEsRLf94H97zWsUD45aFy5sDwJJQA7V2r5DANDzAFCDw1EaWRE6eaUZm24TspbEr7uASeeQq3neTfP58BB`
   (winningSide 1 terverifikasi) + claimWinnings
   `2rToDfLgoiSGY2xBsPJqyCvNdFAX3Ap2GtC3uXh9p65i3RoNvpwDQXDgX1qps7S1XmSZSJmB46PaACrmLCAA4r6Z`
   (+9,512016 mUSDC). Detail di `RESOLUTION_LOG.md`.
2. **Tes claimLpResiduals — ✅ SELESAI 5 Des 21:55 WIB.**
   M1–M5 + TEST: excess 0, tidak ada yang diklaim. G1 legs: klaim
   berhasil (3 sig di `RESOLUTION_LOG.md`) + settlement redeemPair
   → **+59,999998 mUSDC** kembali. Catatan jujur: dari 320 mUSDC
   deposit LP, 260 mUSDC (M1–M5 + TEST) tidak kembali karena excess
   on-chain 0. Saldo builder akhir: SOL 9,67942494 · mUSDC 734,448186.
3. **Upload video demo** (`kilat-market-demo.mp4`, 63,7 detik) ke hosting
   publik oleh user sendiri, lalu cantumkan linknya di submission.
4. **Persetujuan user atas preview ini**, lalu submit.

## Catatan jujur untuk juri (sudah ada di draf)

- Resolusi manual & terpusat (authority = creator); tanpa oracle/timelock
  on-chain — mitigasi: aturan menang eksplisit, bukti 2 sumber sebelum
  resolve, jendela dispute 1 jam, market tanpa bukti cukup dibiarkan
  unresolved. Rencana lanjutan: adapter Pyth/Switchboard.
- Program pm-AMM belum diaudit pihak ketiga; single-key upgrade authority.
- Devnet only selama hackathon; tidak ada dana pengguna yang dipertaruhkan.
- Bug nyata yang ditemukan & diperbaiki selama hackathon: durasi 300 detik
  gagal `InvalidDuration` (dipakai 360 detik); websocket devnet rusak
  (semua script HTTP-only); `confirmTransaction` di `fundBurner` gagal
  (diganti polling HTTP + fallback saldo — live di bundle terbaru).
