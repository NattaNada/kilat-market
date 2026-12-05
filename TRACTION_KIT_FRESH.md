# TRACTION KIT — FRESH (2 Des 2026, market M4 + M5)

> **Dibuat 2 Des 2026 ~19:52 WIB. DRAF SAJA — user yang posting sendiri.**
> Semua market lama (M1/M2/M3/G1) sudah resolve — JANGAN dipakai lagi
> untuk traction. Pakai 2 market fresh di bawah ini.
>
> **Aturan main (sama seperti TRACTION_KIT.md):** hanya ajak **real
> user** — teman, grup WA, followers X/Facebook. JANGAN buat wallet
> palsu, JANGAN wash trading, JANGAN janjikan hadiah / profit. Semua
> trade di **devnet**, pakai mUSDC (mock USDC) yang **tidak punya nilai
> riil** dan **bukan uang beneran**. Kalau ada yang tanya "dapat apa?",
> jawab jujur: dapat pengalaman nyoba prediction market + bantu produk
> hackathon kami, bukan uang.
>
> **Target: 10–20 orang** yang benar-benar buka link dan trade minimal
> 1 kali. Catat hasilnya (jumlah wallet unik, trade, volume) dari chain
> — jangan karang.

## Market FRESH (aktif 1 jam, berakhir ~20:51 WIB)

| Market | Nama | Berakhir (WIB) | Harga referensi saat create |
|---|---|---|---|
| **M4 — BTC** | Will BTC rise in the next hour? | **20:51:32 WIB** | **$60.048,15** USDT (Binance spot, 19:51:27 WIB; CoinGecko $59.977) |
| **M5 — SOL** | Will SOL rise in the next hour? | **20:51:46 WIB** | **$72,43** USDT (Binance spot, 19:51:27 WIB; CoinGecko $72,37) |

**Aturan menang:** YES jika harga (Binance spot) pada endTs LEBIH
TINGGI dari harga referensi di atas; NO jika lebih rendah/sama.
Detail + sumber cek: `RESOLVER.md` §2. Harga referensi tercatat di
`quickstart-test/kilat-market-4.json` dan `kilat-market-5.json`.

**Link market (pakai ini di semua postingan):**
- M4 — BTC 1 jam: https://pm-amm-devnet.vercel.app/market/204573343440391
- M5 — SOL 1 jam: https://pm-amm-devnet.vercel.app/market/103660959909668

**Solscan (verifikasi on-chain):**
- M4 PDA `BthHMcRu3YJ25CMFivoGjmjugnkeGtQnUxfXN7z28QW6`:
  https://solscan.io/account/BthHMcRu3YJ25CMFivoGjmjugnkeGtQnUxfXN7z28QW6?cluster=devnet
- M5 PDA `FSndMnFcx3P8idtk72ZRjLWdPVPmERPqsngF5hsjUfbd`:
  https://solscan.io/account/FSndMnFcx3P8idtk72ZRjLWdPVPmERPqsngF5hsjUfbd?cluster=devnet

**App Kilat Market:** [URL APP KILAT — isi setelah deploy]
(sementara, arahkan ke link market di atas lewat reference app
pm-amm-devnet — tulis jelas itu link reference app, bukan app Kilat.)

**Status on-chain (terverifikasi 19:52 WIB):** kedua PDA ada di devnet,
`winningSide = 0` (belum resolve — JANGAN resolve sebelum berakhir,
biarkan berjalan 1 jam untuk traction). Likuiditas 50 mUSDC/market,
seed YES 5 mUSDC/market (bagian dari create, bukan traction).

**Cara 3 langkah (tulis persis ini di semua materi):**
1. Buka link market di atas.
2. Wallet otomatis dibuat di browser + diisi 1.000 mUSDC gratis
   (tidak perlu install wallet, tidak perlu ganti network).
3. Pilih YES atau NO, trade 5 mUSDC, selesai. Kalau tebakanmu benar
   setelah market berakhir, claim 1 mUSDC per token.

---

## 1. Postingan X (Bahasa Indonesia)

> Cobain yuk, gratis — tebak BTC/SOL naik atau turun 1 jam ke depan ⚡
>
> Ini Kilat Market, prediction market yang lagi kami bangun buat
> hackathon Solana. Buka link, wallet otomatis terisi 1.000 mUSDC
> (devnet, BUKAN uang beneran), trade YES/NO 1 tap.
>
> 👉 BTC 1 jam (berakhir 20:51 WIB):
> https://pm-amm-devnet.vercel.app/market/204573343440391
> 👉 SOL 1 jam (berakhir 20:51 WIB):
> https://pm-amm-devnet.vercel.app/market/103660959909668
>
> 3 langkah: buka link → wallet otomatis → trade 5 mUSDC.
> Tebakanmu benar = claim setelah market selesai.
> #Solana #PredictionMarket #Devnet

**English (short version, untuk X juga):**

> Try it free ⚡ Will BTC/SOL go up or down in the next hour?
>
> Kilat Market — a 1-hour prediction market on Solana (pm-AMM).
> Open the link, a burner wallet is auto-funded with 1,000 test
> mUSDC (devnet, NOT real money), trade YES/NO in one tap.
>
> 👉 BTC: https://pm-amm-devnet.vercel.app/market/204573343440391
> 👉 SOL: https://pm-amm-devnet.vercel.app/market/103660959909668
>
> Both end ~20:51 WIB. No install, no real money. Just try it and
> tell us what breaks.

---

## 2. Postingan Facebook (Bahasa Indonesia, santai)

> Teman-teman, bantuin cobain dong 🙏
>
> Aku lagi bangun Kilat Market — tempat nebak harga BTC/SOL naik
> atau turun 1 jam ke depan, buat hackathon Solana. Ini masih versi
> tes (devnet), jadi GRATIS dan nggak pakai uang beneran sama sekali.
>
> Caranya gampang banget:
> 1️⃣ Buka link ini (pilih BTC atau SOL):
> BTC 👉 https://pm-amm-devnet.vercel.app/market/204573343440391
> SOL 👉 https://pm-amm-devnet.vercel.app/market/103660959909668
> 2️⃣ Wallet otomatis dibuat + diisi 1.000 mUSDC gratis
> 3️⃣ Pilih YES atau NO, trade 5 mUSDC, selesai
>
> Market-nya cuma 1 jam, berakhir jam 20:51 WIB malam ini. Kalau
> tebakanmu benar, nanti bisa claim setelah market-nya selesai.
>
> Yang penting: ini BUKAN judi dan BUKAN investasi — uang tes doang,
> nggak ada yang bisa ditarik jadi rupiah. Cuma bantuin ngetes
> produknya, sekalian seru-seruan nebak harga 😄
> Komen ya kalau udah coba, YES atau NO?

---

## 3. Pesan WA (pendek, buat grup / personal)

> Halo, bantuin cobain dong — gratis, 1 menit 🙏
>
> Aku lagi ikut hackathon Solana, bangun Kilat Market: nebak BTC/SOL
> naik/turun 1 jam ke depan. Ini versi tes (devnet), bukan uang beneran.
> Market-nya berakhir jam 20:51 WIB malam ini, jadi buruan sebelum
> tutup.
>
> Caranya:
> 1. Buka: BTC https://pm-amm-devnet.vercel.app/market/204573343440391
>    atau SOL https://pm-amm-devnet.vercel.app/market/103660959909668
> 2. Wallet otomatis terisi 1.000 mUSDC gratis
> 3. Pilih YES/NO, trade 5 mUSDC
>
> Kalau benar, nanti bisa claim. Makasih ya yang udah bantu ngetes! ⚡

**English (short, for WA / Telegram):**

> Quick favour — free, 1 minute 🙏
>
> I'm building Kilat Market for a Solana hackathon: bet YES/NO on
> BTC/SOL in the next hour. Devnet only, NOT real money. Both markets
> end ~20:51 WIB tonight.
>
> 1. Open: BTC https://pm-amm-devnet.vercel.app/market/204573343440391
>    or SOL https://pm-amm-devnet.vercel.app/market/103660959909668
> 2. A wallet is auto-funded with 1,000 test mUSDC
> 3. Pick YES or NO, trade 5 mUSDC
>
> Thanks for testing! ⚡

---

## 4. Tutorial 30 detik (untuk dikirim bareng link / jadi caption)

> **Cobain Kilat Market dalam 30 detik:**
> 1. Buka link market (di atas).
> 2. Tunggu 5 detik — wallet dibuat otomatis, saldo 1.000 mUSDC muncul.
>    (Kalau diminta ganti network: pastikan Solana Devnet.)
> 3. Klik YES atau NO → isi 5 → Konfirmasi.
> 4. Selesai! Cek posisimu di halaman yang sama. Kalau menang,
>    tombol Claim muncul setelah market berakhir (~20:51 WIB).

---

## 5. Yang BOLEH dan TIDAK BOLEH dibilang

| ✅ Boleh | ❌ Jangan |
|---|---|
| Gratis, devnet, tanpa uang beneran | Menjanjikan hadiah / uang / profit |
| Bantu ngetes produk hackathon | Bilang ini investasi / judi / bisa cuan |
| Wallet otomatis, 1 tap, tanpa install | Bilang mUSDC bisa ditarik jadi rupiah |
| Tebakan benar = claim 1 mUSDC per token (test) | Mengarang jumlah pengguna / volume |
| Link market + cara 3 langkah | Memakai akun palsu / bot untuk trade |

---

## 6. Cara mencatat traction (setelah market berakhir, ~21:00 WIB)

Setelah orang trade, cek dari chain (bukan dari perasaan):
- Jumlah wallet unik yang trade di M4/M5 (via `fetchMarkets` /
  Solscan per PDA).
- Jumlah trade + volume mUSDC + fee yang dihasilkan.
- Tulis angka sebenarnya itu ke `SUBMISSION_DRAFT.md` §7 sebelum submit.
  Kalau angkanya kecil, tulis kecil — jujur lebih baik daripada ketahuan
  mengarang saat juri cek on-chain.
- **Resolve M4/M5 hanya SETELAH endTs** (~20:51 WIB) pakai aturan di
  atas + harga Binance klines 1 jam / CoinGecko di endTs (lihat
  `RESOLVER.md` §2 dan `RESOLUTION_LOG.md` untuk pola M1/M2).

**Kalimat ajakan paling kuat (pakai ini kalau hanya boleh 1 kalimat):**

> Buka link, wallet otomatis terisi 1.000 mUSDC gratis, tebak BTC/SOL naik atau turun 1 jam ke depan — tanpa install wallet, tanpa uang beneran, berakhir 20:51 WIB malam ini: https://pm-amm-devnet.vercel.app/market/204573343440391
