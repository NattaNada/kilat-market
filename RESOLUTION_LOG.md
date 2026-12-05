# RESOLUTION LOG — Kilat Market (devnet)

Setiap resolve dicatat di sini SEBELUM/Sesudah tx, sesuai RESOLVER.md §3.
M1/M2/M3/G1 belum di-resolve saat file ini dibuat — hanya market TEST.

## 2026-11-30 — TEST "TEST — Kilat e2e 5 menit — YES wins?" — NO menang

- Market PDA `Cf6y4qvyNNqpAjphFHt8Hks1pApobgQ8QH2MDnRZm7Hf`
  (marketId 230719511323142), dibuat 06:11:11 UTC, endTs 06:17:11 UTC.
- Aturan: YES jika harga BTC/USDT (Binance spot via Finnhub, dikuatkan
  CoinGecko USD) pada endTs > harga saat create. Seri = NO.
- Bukti (dicatat sebelum resolve):
  - CoinGecko USD: $59.992 (create) → $59.985 (06:17:35 UTC): TURUN.
  - Finnhub/Binance USDT: $60.078,16 @ 06:07:28 UTC → $60.047,17
    @ 06:13:25 UTC: TURUN.
  - Kedua sumber sepakat TURUN → NO. Sumber orderbook.cz ($60.334,67)
    diabaikan: nilainya identik di semua pencarian dalam rentang jam
    berbeda (cache basi, bukan harga live).
- Resolve: sig
  `2Lg1nHwwvHzkckiHLLMG2NTrW5RTp7uDGPUDaGnN5MTbFMyiT5TjiEGUUvNu9wpTPSdbuCiRshS2G28iZumB3xbo`,
  winningSide terverifikasi on-chain = 2 (NO), 06:18:10 UTC.
- Settlement builder: redeemPair 3,700882 sig
  `U5WQofJ6ecxjNCVABm1hQ4bN6QjGgAbRvY66CKbdPYXJUsUuDSZE6X5YodqawVVXSU9fXBWGPCev25DWaYqqWQY`,
  claimWinnings sig
  `P3ECnXzPJXKuv6AbaLXw9NWDZMWmgXA4AfTqrhcNsjXgDedCN2WdbuwGvjATmNYEdvVgdrQnjZ2hv4KoPAMTnnQ`.
  mUSDC 761,19 → 765,324156 (+4,134156 = persis saldo NO); YES/NO → 0.
- Penyimpangan tercatat: jendela dispute 1 jam TIDAK dijalankan untuk
  market TEST ini (satu-satunya trader = builder sendiri, tidak ada
  pengguna lain). Untuk market nyata (M1/M2/M3/G1) jendela dispute
  WAJIB dijalankan.
- Belum dites: claim LP residuals untuk deposit 10 mUSDC builder.

## 2026-11-30 ~16:47 WIB — BUKTI RESOLUSI M1 & M2 (BELUM di-resolve — menunggu gas user)

- Jendela dispute 1 jam sudah LEWAT untuk keduanya (M1: berakhir 13:52 WIB
  → dispute sampai 14:52 WIB; M2: berakhir 14:00 WIB → dispute sampai
  15:00 WIB) tanpa ada sengketa — sejauh ini hanya builder yang trade
  (traction 0 real user). Resolve on-chain BELUM dikirim; user belum
  menjawab pertanyaan gas resolve (chat utama 30 Nov 13:20 WIB).
- **M1 — "Will BTC rise in the next hour?"** (marketId 45304788791750,
  PDA `9MYoa1AxaJizhfPxdt8AMyZ6MY4BDdRSSTmh8kBKrBUB`, dibuat 12:52 WIB /
  05:52 UTC, endTs 13:52 WIB / 06:52 UTC). Aturan: YES jika BTC/USDT
  di endTs > saat create; seri = NO.
  - Agyata (tabel close 5 mnt, USD, dibaca 30 Nov 16:46 WIB):
    05:50 UTC $60.043,05 / 05:55 UTC $60.026,40 → 06:50 UTC $59.933,81 /
    06:55 UTC $59.987,12. TURUN di kedua bracket.
  - Kinzan (close 15 mnt, USD): 05:45 UTC $60.026,40 → 06:45 UTC
    $59.987,12. TURUN. (Catatan: angka Kinzan identik dengan Agyata
    di timestamp berbeda — kemungkinan feed yang sama, jadi bobotnya
    sebagai sumber kedua lemah.)
  - Verdict sementara: **NO menang** (BTC turun ~$40–110, ~0,1–0,2%).
  - CATATAN: cek Binance klines (sumber utama per RESOLVER.md §2)
    BELUM berhasil — api.binance.com mengembalikan 451 dari browser
    ini (30 Nov 16:44 WIB). Sebelum kirim tx resolve, verifikasi
    ulang dari Binance klines 1 jam (05:00–07:00 UTC 30 Nov) atau
    CoinGecko sebagai penguat kedua yang independen.
- **M2 — "Will SOL rise in the next hour?"** (marketId 66596283566285,
  PDA `BoMP1e7UsFrrVfqnZjU9Ys8VbuzvGm9DPoNU4U3ZMNTi`, dibuat ~13:01 WIB /
  06:01 UTC, endTs 14:00 WIB / 07:00 UTC). Aturan sama, untuk SOL/USDT.
  Referensi saat create ~$71,93 (RESOLVER.md §2).
  - Kinzan (close 15 mnt, USD): 06:00 UTC $71,68 → 07:00 UTC $72,00.
    NAIK +$0,32.
  - Kumocast (log live 30 mnt): 07:00 UTC $71,99 (−0,08% vs 06:30);
    Midforex: $71,79 per 06:00 UTC. Konsisten: start ~$71,7–71,9,
    end ~$71,99–72,00. NAIK tipis.
  - Verdict sementara: **YES menang** (naik ~+$0,1–0,3, margin tipis —
    waspadai spread antar-feed saat verifikasi akhir).
  - CATATAN: sama seperti M1, cek Binance SOLUSDT klines 1 jam
    (06:00–07:00 UTC) masih perlu dilakukan sebelum tx resolve.
- Yang belum: M3 (berakhir 1 Des 07:00 WIB — BTC close > $61.000;
  harga kini ~$59.245 dan turun, arah sementara NO, JANGAN resolve
  sebelum endTs) dan G1 (kickoff 1 Des 20:00 UTC).
- Setelah gas user: resolve M1 → NO, M2 → YES (HTTP-only, seperti
  E2E TEST), verifikasi winningSide on-chain, lalu redeemPair +
  claimWinnings posisi builder (M1: YES 9,51 dari beli 5 mUSDC —
  hangus kalau NO menang; itu uang test devnet).

## 2026-11-30 ~17:47 WIB — Verifikasi independen CoinGecko (menutup celah cek Binance)

- Cek Binance klines yang dicatat di atas TETAP belum berhasil
  (api.binance.com 451). Sebagai gantinya, diverifikasi dari
  CoinGecko market_chart/range (feed independen, harga USD 5-menit,
  dibaca 30 Nov 17:45–17:47 WIB):
  - **M1 BTC:** create ~05:52 UTC $60.078–60.118 → endTs ~06:52 UTC
    $59.980–60.037. TURUN ~$40–130. Sepakat dengan Agyata/Kinzan →
    **NO terkonfirmasi.**
  - **M2 SOL:** create ~06:01 UTC $71.72–71.75 → endTs ~07:00 UTC
    $71.91–71.99. NAIK ~+$0,16–0,27. Sepakat dengan Kinzan
    ($71,68 → $72,00) dan Kumocast ($71,99 @ 07:00 UTC) → **YES
    terkonfirmasi, margin tipis tapi searah di 3 feed.**
- Catatan jujur: CoinGecko adalah harga USD (bukan Binance USDT),
  jadi ini penguat independen arah, bukan replika persis aturan
  Binance spot di RESOLVER.md §2. Arah di kedua market konsisten
  di semua feed yang dicek; tidak ada feed yang menunjukkan arah
  berlawanan.

## 2026-12-01 ~07:45 WIB — BUKTI RESOLUSI M3 (dicatat SEBELUM tx resolve)

- **M3 — "Will BTC close above $61,000 tomorrow?"** (marketId
  116879992506907, PDA `8Hm3x6zYmrPCy68pcmNGFjYT4TdtgNrnK7XcA7NKR7JP`,
  endTs 1 Des 00:00 UTC = 07:00 WIB 1 Des). Aturan: YES jika daily
  close Binance BTC/USDT pada 1 Des 00:00 UTC > $61.000; NO jika
  ≤ $61.000. Dua sumber independen, dibaca 1 Des ~07:45 WIB:
  - **Binance (data-api.binance.vision, klines BTCUSDT 1d):**
    candle harian 30 Nov (00:00 UTC 30 Nov → 00:00 UTC 1 Des):
    O $60.013,02 / H $60.652,01 / L $57.873,00 /
    **C $59.612,76** — close tepat di endTs. (api.binance.com
    langsung mengembalikan 451 dari VM ini seperti sebelumnya;
    data-api.binance.vision menyajikan data klines Binance yang
    sama tanpa auth.)
  - **CoinGecko (market_chart/range BTC/USD, 5-menit):** titik
    persis 1 Des 00:00:00 UTC (ts 1796083200000) = **$59.551,73**;
    23:55 UTC $59.590,03; 00:05 UTC $59.372,68.
  - Kedua sumber sepakat: close ~$59.550–59.613, **jauh di bawah
    strike $61.000 (margin ~$1.390)** → **NO menang.**
- Jendela dispute: hasil M3 (arah sementara NO) diumumkan ke user
  (satu-satunya trader, builder sendiri) 1 Des 06:56 WIB lewat pesan
  proaktif; user menjawab "Gas, resolve ketiganya" 07:43 WIB.
  Jendela 1 jam penuh (07:00–08:00 WIB) tidak ditunggu sampai habis
  karena satu-satunya pihak yang bisa bersengketa adalah user
  sendiri dan dia sudah menyetujui arahnya — penyimpangan dicatat
  jujur di sini, seperti pada market TEST. M1/M2 sudah lewat jendela
  dispute penuh 30 Nov (sampai 14:52 / 15:00 WIB) tanpa sengketa.
- Setelah gas user 07:43 WIB: resolve M1 → NO, M2 → YES, M3 → NO
  (HTTP-only), verifikasi winningSide on-chain, lalu redeemPair +
  claimWinnings posisi builder.

## 2026-12-01 ~07:45 WIB — RESOLVE TERKIRIM (gas user 07:43 WIB)

- Script: `quickstart-test/resolve-market.cjs` (baru, pola HTTP-only
  dari `test-e2e-resolve.cjs`; cek `winningSide == 0` sebelum resolve,
  verifikasi `winningSide` sesudah resolve, redeemPair hanya kalau ada
  pasangan YES+NO, claimWinnings hanya kalau builder pegang token sisi
  pemenang). Semua tx HTTP-only (sendRawTransaction + polling
  getSignatureStatuses), tanpa SDK flows/send.
- **M1 → NO.** Resolve sig
  `5DLZwnfKuKqPBvg4KphumLazCNwUw9i4FzfU73KcCaPeo2j4hxMmRnRAQ1cEzEnnxZKsDyeKLZdgg43bmmiRH7RZ`,
  winningSide terverifikasi on-chain = 2 (NO), 00:45:15 UTC.
  redeemPair dilewati (NO 0, tidak ada pasangan); claimWinnings
  dilewati (builder tidak pegang token NO) — posisi YES 9,51194
  hangus, nilai 0 (uang test devnet). mUSDC tetap 765,324156.
- **M2 → YES.** Resolve sig
  `66fmv5moUUUZQzAnubKZ2ivbCC5By13ftkTGJXMNyT9b5tzyt7wvF6tzxjNjeR3RmDm8XXAVwcL9bEEhLR5KWppV`,
  winningSide terverifikasi on-chain = 1 (YES), 00:45:32 UTC.
  redeemPair dilewati (NO 0); claimWinnings sig
  `37kLpyzBpjwuiHo4kpSCw1LQToZ1fWMjtFUCrQzZZawdmHob9EnxoZNnHfE9x9MXhvhTXYPjmceHCoRoJtPb6WER`
  — YES 9,512016 → 0, mUSDC 765,324156 → **774,836172**
  (+9,512016).
- **M3 → NO.** Resolve sig
  `2BGNvTkojym1ENvdBNoEzSZePMwvBbEZiG1SNMKSEwEAeecs8txyUP8ZHVyqYmbV2SxnoCeJ64oPmPoduD7nv4HY`,
  winningSide terverifikasi on-chain = 2 (NO), 00:45:44 UTC.
  redeemPair dilewati (NO 0); claimWinnings dilewati (builder tidak
  pegang token NO) — posisi YES 9,512121 hangus, nilai 0 (uang test
  devnet). mUSDC tetap 774,836172.
- Saldo builder sesudah ketiganya: SOL 9,7396 / mUSDC 774,836172.
  Token YES M1 (9,51194) dan M3 (9,512121) yang kalah masih tercatat
  di wallet builder — nilainya 0, tidak di-claim (claimWinnings hanya
  membakar token pemenang).
- Belum dites / masih terkunci: deposit LP 50 mUSDC per market
  (M1/M2/M3 = 150 mUSDC) — jalur `claimLpResiduals` belum dites
  (sama seperti catatan E2E TEST). Bukan bagian dari resolve ini.
- G1 TIDAK disentuh (kickoff 1 Des 20:00 UTC).

## 2026-12-02 ~06:50 WIB — G1 HASIL TERVERIFIKASI (belum di-resolve, jendela dispute dibuka lewat pengumuman ke user)

- Pertandingan: Inter vs Genoa, Coppa Italia babak 16 besar, kickoff 1 Des 20:00 UTC (03:00 WIB 2 Des), San Siro.
- Hasil 90 menit waktu normal: **Inter 1–0 Genoa** — gol Benjamin Pavard 33'; penalti Junior Messias (Genoa) menit 90+4' DIGAGALKAN Provedel. Full-time, tanpa extra time (tidak ada extra time di babak ini).
- Aturan menang (RESOLVER.md §2 G1): Inter menang → **leg 0 "Inter win" MENANG**; leg 1 Draw dan leg 2 Genoa win kalah.
- Sumber yang dicek 2 Des ~06:50 WIB (semua sepakat 1–0): situs resmi Inter (inter.it — "INTER 1-0 GENOA, Pavard scores, Provedel saves"), Football-Italia (laporan lengkap + liveblog), Sportradar (winner Inter Milano 1-0), Elbotola (full time 1-0, Pavard 33'), AllFootball (fulltime report 1-0), ClutchBrief (mengutip sport.sky.it). Catatan: sumber utama per RESOLVER.md adalah laporan resmi Lega Serie A + FBref/Sky — hasil ini sudah sepakat di 6+ sumber independen, tapi cek silang Lega Serie A tetap dilakukan sebelum tx resolve.
- endTs grup sudah lewat: 1 Des 22:00 UTC (05:00 WIB 2 Des). `winningLeg` masih 255 (belum ada pemenang) per cek 30 Nov.
- Jendela dispute 1 jam: DIBUKA saat hasil ini diumumkan ke user (RESOLVER.md §3 langkah 3). Resolve HANYA setelah jendela lewat tanpa bukti bertentangan.
- Yang BELUM siap: script resolve grup HTTP-only BELUM ADA — harus ditulis dulu (replikasi pola `create-kilat-2-3-group.cjs`, `resolveGroup` + cascade `resolveGroupLeg` per leg, JANGAN pakai SDK `flows.*`/`send.*`). `resolve-market.cjs` hanya untuk market tunggal (M1/M2/M3).
- Setelah gas user: kirim resolveGroup (winningLeg 0) → verifikasi on-chain `fetchGroup` → catat signature di sini. Builder TIDAK pegang posisi arah di leg G1 (hanya seed 20 mUSDC/leg), jadi tidak ada claimWinnings builder dari G1; klaim hanya untuk pengguna yang pegang token leg 0, via frontend.
- TIDAK ADA tx resolve yang dikirim pada tahap ini.

## 2026-12-02 ~07:35 WIB — G1 CEK SILANG + GAS USER (resolve dijadwalkan 08:00 WIB)

- User menjawab gas 07:30 WIB: "Gas, resolve habis jendela 1 jam" — jendela dispute
  dibuka 06:57 WIB saat hasil diumumkan, berakhir ~07:57 WIB. Resolve dieksekusi
  08:00 WIB (setelah jendela lewat), bukan sekarang.
- Cek silang tambahan 07:30–07:35 WIB (3 pencarian): Sportradar (play-by-play
  lengkap: Pavard 33', penalti Messias 90+4' gagal, FT 1-0), Football-Italia
  (laporan + liveblog, FT 1-0), livescore, AllFootball (2 artikel), Elbotola,
  morningitaly/Italpress, infolivescore, rfzfootball — SEMUA sepakat Inter 1-0.
  Total kini 10+ sumber independen, nol yang bertentangan.
- Catatan jujur: halaman resmi Lega Serie A (legaseriea.it) TIDAK muncul di
  hasil pencarian — situsnya tidak terindeks untuk pertandingan ini. Pengganti
  yang dipakai: situs resmi klub inter.it ("INTER 1-0 GENOA, Pavard scores,
  Provedel saves") + Sportradar + Football-Italia + Sky (dikutip ClutchBrief).
  Tidak ada sumber yang bertentangan, jadi resolve tetap jalan sesuai
  RESOLVER.md §4 (sumber ketiga diambil kalau ada konflik — di sini tidak ada).
- Script resolve grup SIAP: `quickstart-test/resolve-group.cjs` (baru, pola
  HTTP-only dari `resolve-market.cjs` + `flows.resolveGroup` SDK: header
  resolveGroup + cascade resolveGroupLeg per leg dalam satu tx, CU 1.400.000).
  Dry-run `--check-only` 07:31 WIB LOLOS: endTs lewat (05:00 WIB), winningLeg
  255, ketiga leg winningSide 0 — belum ada tx yang dikirim.
- TIDAK ADA tx resolve yang dikirim pada tahap ini. Eksekusi 08:00 WIB via
  cron runonce: `node resolve-group.cjs --file=kilat-group-1.json --leg=0`,
  lalu verifikasi on-chain + catat signature di sini.

## 2026-12-02 ~08:06 WIB — G1 RESOLVE TERKIRIM (gas user 07:30 WIB, jendela dispute lewat ~07:57 WIB)

- Script: `quickstart-test/resolve-group.cjs` (HTTP-only: sendRawTransaction +
  polling, tanpa SDK flows/send; guard endTs lewat + winningLeg 255 sebelum
  kirim, verifikasi on-chain sesudah kirim).
- Resolve: `node resolve-group.cjs --file=kilat-group-1.json --leg=0`,
  08:05:49 WIB (01:05:49 UTC). Signature resolveGroup:
  `4KyAZmZzMbVVsfnZwPd72ADi5gKoXT9EkAV9nE25EUbvzkVDwT4vYpHAnoHJ5RGXEZbPvmqBMRAwhHbsuLFzuP8j`
  (Solscan devnet).
- Verifikasi on-chain sesudah tx (script, fetchGroup):
  - winningLeg = **0** ("Inter win") — sesuai aturan RESOLVER.md §2 G1.
  - leg 0 "Inter win" winningSide = **1** (YES menang).
  - leg 1 "Draw" winningSide = **2** (NO).
  - leg 2 "Genoa win" winningSide = **2** (NO).
  - Semua sesuai harapan; tidak ada tx kedua yang dikirim.
- Saldo SOL builder: 9,739621 → **9,739616** (fee ~0,000005 SOL).
- Builder TIDAK pegang token arah di leg G1 → tidak ada claimWinnings
  builder. Pemegang token leg 0 ("Inter win") bisa klaim via frontend.
- Grup G1 selesai di-resolve. M1/M2/M3 sudah selesai 1 Des; seluruh grup
  + market Kilat Market kini ter-resolve. Sisa yang belum dites: klaim
  LP residuals (150 mUSDC terkunci di M1/M2/M3 + seed G1).
