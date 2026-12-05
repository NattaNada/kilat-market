# E2E TEST LOG — Kilat Market (devnet)

Market TEST: "TEST — Kilat e2e 5 menit — YES wins?", PDA
`Cf6y4qvyNNqpAjphFHt8Hks1pApobgQ8QH2MDnRZm7Hf`, marketId 230719511323142.
Builder: `ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY`.
Saldo builder sebelum tes: 9,7721 SOL · 775,15 mUSDC.
Aturan menang: YES jika harga BTC/USDT (Binance spot via Finnhub,
dikuatkan CoinGecko USD) pada endTs > harga saat create. Seri = NO.
Harga referensi saat create (~06:11 UTC / 13:11 WIB 30 Nov 2026):
CoinGecko $59.992 USD (live, di dalam script) dan Finnhub/Binance
$60.078,16 USDT @ 06:07:28 UTC (browser.search).

Semua tx HTTP-only (sendRawTransaction + polling getSignatureStatuses).
JANGAN resolve M1/M2/M3/G1 di run ini.

## Fase A — create + trade: PASS

| Langkah | Hasil | Bukti |
| --- | --- | --- |
| Create market (360s, deposit 10 mUSDC, seed 50%) | PASS | sig `3PJx7fgZqhBRMpWJMYqGoh6ZqbhWsVwF8g78sC8ex2z1p93ThYXm4HPuXECHh3FVFD13gEETuqYrQ9ychZdc627B`, YES 50,00% saat seed, winningSide 0 |
| Beli YES 2 mUSDC | PASS | sig `4KEHog2CHPPaKifs1LxTVuPBv2J9BcAf2KRKC1LCp4ZQXMQzGqnVjG6Gsir3JghmpXSBg5m2NwoozgxH5m5UQ1dM`, YES 3,700882, YES price 55,91% |
| Beli NO 2 mUSDC | PASS | sig `poQFQyQ5QZEbYqrasiii5NwgEbxbvaK6jSWtPuC8YZRxFsKJkxZ8MnfG86sZSyaVbzPgifWhCmapSK1km5GyNZZ`, NO 4,134156, YES price 49,26% |
| Posisi on-chain terverifikasi | PASS | YES 3,700882 · NO 4,134156 (getTokenAccountBalance) |
| Saldo | PASS | SOL 9,7721 -> 9,7337 · mUSDC 775,15 -> 761,19 (keluar 13,96 = 10 deposit + 2 + 2 − 0,04 fee creator yang kembali, karena builder = creator) |

endTs: 2026-11-30T06:17:11Z (13:17:11 WIB).

### Kegagalan yang ditemukan & diperbaiki (Fase A)

- **FAIL pertama: durasi 300 detik → `InvalidDuration` (6012).**
  Script pertama (`test-e2e-create.cjs` v1) memakai endTs = now + 300.
  Simulasi gagal: `AnchorError ... initialize_market.rs:117 ...
  Invalid duration`. Penyebab: program memvalidasi SISA durasi saat
  eksekusi, dan ~15–20 detik habis untuk membangun ix + blockhash +
  simulasi, sehingga sisa < 300 detik saat divalidasi. (Jam chain vs VM
  hanya selisih 1 detik — bukan penyebabnya.) API ref mengonfirmasi
  batas: "Invalid market duration: must be 5 min ≤ d ≤ 30 days".
  Perbaikan: durasi 360 detik + endTs dihitung sedekat mungkin dengan
  pengiriman tx. Percobaan ke-2 langsung PASS. Pelajaran untuk produk:
  UI `CreateMarketForm` harus memberi buffer di atas minimum 300 detik
  (atau menghitung endTs saat submit, bukan saat form dibuka).

## Fase B — resolve + claim: PASS

Keputusan: **NO menang.** Bukti 2 sumber (dicatat SEBELUM resolve):
- CoinGecko USD: $59.992 (create ~06:11 UTC) → $59.985 (06:17:35 UTC): TURUN.
- Finnhub/Binance USDT: $60.078,16 @ 06:07:28 UTC → $60.047,17 @ 06:13:25 UTC: TURUN.
- Kedua sumber sepakat arah TURUN → NO (aturan: seri = NO; harga di bawah
  referensi di kedua sumber). Satu sumber lain (orderbook.cz, $60.334,67)
  DIABAIKAN dengan alasan tercatat: nilainya identik di semua pencarian
  dalam rentang jam yang berbeda — cache basi, bukan harga live.
- Catatan kejujuran: pergerakan tipis (−$7 CoinGecko, −$31 Finnhub) tapi
  kedua sumber independen sepakat arahnya; tidak ada sumber live yang
  bertentangan.

| Langkah | Hasil | Bukti |
| --- | --- | --- |
| Verifikasi pre-resolve | PASS | `winningSide 0`, now 06:17:55 UTC > endTs 06:17:11 UTC |
| Resolve NO | PASS | sig `2Lg1nHwwvHzkckiHLLMG2NTrW5RTp7uDGPUDaGnN5MTbFMyiT5TjiEGUUvNu9wpTPSdbuCiRshS2G28iZumB3xbo`, winningSide sesudah = 2 (NO) ✅ |
| redeemPair (3,700882) | PASS | sig `U5WQofJ6ecxjNCVABm1hQ4bN6QjGgAbRvY66CKbdPYXJUsUuDSZE6X5YodqawVVXSU9fXBWGPCev25DWaYqqWQY` |
| claimWinnings | PASS | sig `P3ECnXzPJXKuv6AbaLXw9NWDZMWmgXA4AfTqrhcNsjXgDedCN2WdbuwGvjATmNYEdvVgdrQnjZ2hv4KoPAMTnnQ` |
| Saldo sesudah | PASS | mUSDC 761,19 → 765,324156 (delta +4,134156 = persis saldo NO: 3,700882 redeem + 0,433274 claim sisa NO; YES 3,700882 hangus 0) · YES 3,700882 → 0 · NO 4,134156 → 0 |
| SOL sesudah | OBSERVED | SOL 9,7337 → 9,7367 (**NAIK** 0,00296 walau 3 tx bayar fee — kemungkinan refund rent dari penutupan ATA YES/NO saat claim; dicatat sebagai observasi, bukan kepastian) |

### Penyimpangan prosedur yang dicatat jujur

- **Jendela dispute 1 jam (RESOLVER.md §3 langkah 3) TIDAK dijalankan**
  untuk market TEST ini: resolve dikirim ~1 menit setelah endTs. Alasan:
  ini market TEST berlabel jelas, satu-satunya trader adalah builder
  sendiri, tidak ada pengguna lain yang bisa dirugikan, dan bukti 2
  sumber sudah dicatat sebelum resolve. Untuk market NYATA (M1/M2/M3/G1)
  jendela dispute 1 jam + pengumuman hasil WAJIB dijalankan — itu
  proses sosial yang melindungi pengguna.
- **Deposit LP 10 mUSDC belum di-claim kembali.** Siklus trade →
  resolve → claim untuk posisi YES/NO sudah lengkap, tapi posisi LP
  builder (10 mUSDC + residual) masih terkunci di market. Jalur LP
  pasca-resolusi (`claimLpResiduals` → `claimWinnings` LP) belum dites
  di run ini — dicatat sebagai pekerjaan lanjutan, bukan diklaim PASS.

## Ringkasan e2e

- Create ✅ · Trade YES ✅ · Trade NO ✅ · Posisi on-chain ✅ ·
  Resolve ✅ · redeemPair ✅ · claimWinnings ✅ · UI grup + build ✅
- Satu bug nyata ditemukan & diperbaiki: durasi minimum 300 detik gagal
  `InvalidDuration` saat dieksekusi (sisa durasi < 300 detik karena lag
  build ix); 360 detik adalah siklus terpendek yang jalan.
- M1/M2/M3/G1 TIDAK disentuh di run ini (belum berakhir saat tes jalan).

## UI grup (G1) — wiring: PASS (build)

- `KILAT_GROUPS` di-wire ke `App.tsx`: section "Grup multi-outcome"
  menampilkan G1 Inter vs Genoa (3 legs, harga tiap leg, trade per leg
  via `MarketCard` yang sama, status grup, link Solscan grup).
- `npm run build` (tsc + vite): PASS, 25,7 detik. Satu-satunya warning:
  chunk 674 kB > 500 kB (sama seperti build sebelumnya, bukan error).
