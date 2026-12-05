# RESOLVER — desain resolusi Kilat Market (dokumen desain, BELUM dieksekusi)

> Devnet only. mUSDC tidak punya nilai riil. Dokumen ini menjelaskan
> BAGAIMANA market Kilat di-resolve; tidak ada market yang di-resolve
> oleh dokumen ini. Setiap resolve adalah satu transaksi on-chain dari
> builder wallet, dicatat di `RESOLUTION_LOG.md` saat dilakukan.

## 0. Fakta dasar pm-AMM (dari kit + SDK, terverifikasi)

- **Resolution manual, terpusat.** Yang membuat market adalah
  `authority`-nya; hanya authority itu yang bisa memanggil
  `resolveMarket(market, "yes" | "no")`. Tidak ada oracle, tidak ada
  timelock, tidak ada proses dispute on-chain (kit §7: "Centralized
  resolution — The resolution authority picks the winning outcome").
- `market.winningSide`: `0` = belum di-resolve, `1` = YES menang,
  `2` = NO menang. Pemenang lalu `claimWinnings(market)`:
  1 winning token = 1 mUSDC, tanpa fee. YES + NO selalu bisa
  di-redeem 1:1 untuk mUSDC.
- **Grup multi-outcome:** `resolveGroup({ group, winningLeg })` +
  cascade `resolveGroupLeg` per leg (`flows.resolveGroup` di SDK).
  Di VM ini SDK `flows.*` / `send.*` TIDAK boleh dipakai apa adanya —
  websocket devnet rusak dan `sendAndConfirm` timeout walau tx landed
  (lihat SETUP_LOG §3). Resolve grup harus direplikasi HTTP-only
  (`client.ix.*` + `sendRawTransaction` + polling `getSignatureStatuses`),
  seperti `create-kilat-2-3-group.cjs`.
- **Batasan lain yang harus jujur ke juri/pengguna:** program belum
  diaudit pihak ketiga; single-key upgrade authority; mainnet adalah
  proof-of-concept trust-based yang memegang uang riil — karena itu
  Kilat Market HANYA jalan di devnet selama hackathon.
- Durasi market ≥ 300 detik; resolve hanya boleh SETELAH `endTs`.
  Resolve prematur tidak mungkin secara on-chain (program menolak),
  dan tidak boleh dicoba.

## 1. Siapa yang resolve

- **Builder wallet** `ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY`
  (satu-satunya authority semua market/grup Kilat). Secret key hanya
  di `quickstart-test/devnet-wallet.json` (chmod 600), tidak pernah
  ditulis di log/chat, tidak pernah dipakai di mainnet.
- Tidak ada pihak lain yang bisa resolve. Kalau builder key hilang,
  market tidak bisa di-resolve — itu risiko desain pm-AMM v0.1.0
  yang diterima untuk hackathon.

## 2. Aturan per market (yang sudah LIVE)

### M1 — "Will BTC rise in the next hour?"
- Market 45304788791750, PDA `9MYoa1AxaJizhfPxdt8AMyZ6MY4BDdRSSTmh8kBKrBUB`
- Dibuat 30 Nov 12:52 WIB, `endTs` 13:52 WIB (06:52 UTC). Status saat
  dokumen ini ditulis: `winningSide 0`, YES 53,03%, belum berakhir.
- **Aturan menang:** YES menang jika harga BTC/USDT (Binance spot)
  pada `endTs` LEBIH TINGGI dari harga pada saat pembuatan market
  (12:52 WIB). NO menang jika lebih rendah atau sama (seri = NO,
  karena "rise" harus naik — ditulis eksplisit supaya tidak ambigu).
- **Kelemahan yang dicatat jujur:** saat M1 dibuat, harga referensi
  awal TIDAK dicatat sebagai snapshot di JSON. Jadi resolusi M1 harus
  memakai data historis per jam dari sumber yang sama (Binance),
  bukan membandingkan dua sumber yang berbeda pada dua waktu yang
  berbeda. Pelajaran untuk market berikutnya: **catat harga referensi
  + sumber + timestamp di JSON saat create** (sudah dilakukan untuk
  M2/M3 lewat RESOLVER.md §5 ini).
- **Jadwal resolve:** setelah 13:52 WIB 30 Nov, HANYA jika naik/turun
  bisa diverifikasi dari 2 sumber (lihat §4). Jika tidak bisa
  diverifikasi, market DIBIARKAN unresolved dan dicatat alasannya —
  jangan tebak.

### M2 — "Will SOL rise in the next hour?"
- Market 66596283566285, PDA `BoMP1e7UsFrrVfqnZjU9Ys8VbuzvGm9DPoNU4U3ZMNTi`
- Dibuat 30 Nov ~13:01 WIB, `endTs` 14:00 WIB (07:00 UTC).
- **Aturan menang:** sama seperti M1, untuk SOL/USDT (Binance spot):
  YES jika harga di `endTs` > harga saat pembuatan. Seri = NO.
- **Harga referensi saat pembuatan (dicatat di sini):**
  SOL ~$71,93 USDT (Finnhub/Binance, 30 Nov 05:55 UTC / 12:55 WIB),
  dikuatkan $71,84–$71,96 (CoinGlass, CryptoSlate, CoinLore,
  03:08–05:59 UTC). Harga bergerak — karena itu resolusi WAJIB
  membandingkan harga dari SUMBER YANG SAMA pada dua timestamp,
  bukan membandingkan angka dari dua sumber yang berbeda.

### M3 — "Will BTC close above $61,000 tomorrow?"
- Market 116879992506907, PDA `8Hm3x6zYmrPCy68pcmNGFjYT4TdtgNrnK7XcA7NKR7JP`
- Dibuat 30 Nov ~13:01 WIB, `endTs` 1 Des 00:00 UTC (= 07:00 WIB 1 Des,
  yaitu daily close UTC tanggal 30 Nov).
- **Aturan menang:** YES jika harga penutupan harian (daily close)
  Binance BTC/USDT pada 1 Des 00:00 UTC LEBIH TINGGI dari $61.000.
  NO jika ≤ $61.000. Strike $61.000 = kelipatan $1.000 terdekat di
  atas harga saat pembuatan (~$60.091, Finnhub/Binance BTC/USDT,
  30 Nov 05:58 UTC / 12:58 WIB; dikuatkan $60.332 MetaMask/CoinGecko
  05:23 UTC, $60.440 Faro 02:57 UTC, $60.406 AtomicWallet 04:03 UTC).
- **Jadwal resolve:** setelah 07:00 WIB 1 Des 2026.

### G1 — "Inter vs Genoa — Coppa Italia" (grup, 3 legs)
- Group 84559520885117, PDA `AYUZcFGgVpQsXPEKEoXtyhzybc2g7RX6zR3nqWMcgCus`
- Leg 0 "Inter win" PDA `7cYpRyoLo4qXM7NEgaLtaz5tGdpki7h4MWysa2tByDzJ`
- Leg 1 "Draw" PDA `84UmL3kAe9rtmpMGXW8t8VCVAfUdmddHfJekVWCeNG1z`
- Leg 2 "Genoa win" PDA `HgRzKwNhMYQsBAvL2ioQ1MQrBUGWuZ6K8SVSJEsaL2Ft`
- Pertandingan: Coppa Italia babak 16 besar, Inter vs Genoa,
  **Selasa 1 Des 2026, kickoff 20:00 UTC** (= 03:00 WIB 2 Des).
  Terverifikasi tiga sumber independen: OneFootball
  (`2026-12-01T20:00:00Z`), FBref (1 Des, 20:00), Sky Sports
  (1 Des, 8:00pm). Market berakhir 1 Des 22:00 UTC (05:00 WIB 2 Des).
- **Aturan menang:** hasil setelah **90 menit waktu normal**
  (tidak termasuk extra time / adu penalti — ini standar pasar
  1X2 dan ditulis eksplisit): Inter menang → leg 0; seri → leg 1;
  Genoa menang → leg 2.
- **Sumber skor:** laporan resmi Lega Serie A / Coppa Italia
  (utama) + FBref dan/atau Sky Sports (penguat). Ketiganya harus
  sepakat; kalau tidak sepakat, tunggu laporan resmi.
- **Jadwal resolve:** setelah full-time (kira-kira 21:50 UTC 1 Des)
  DAN setelah `endTs` grup (22:00 UTC 1 Des) — yang mana pun
  lebih akhir. Resolve grup = 1 tx header `resolveGroup` +
  cascade `resolveGroupLeg` per leg (HTTP-only, lihat §0).

## 3. Prosedur resolve (langkah demi langkah, untuk setiap market)

1. Tunggu sampai `endTs` lewat. Verifikasi `winningSide == 0`
   via `fetchMarket` (jangan resolve dua kali).
2. Ambil hasil dari **2 sumber independen** sesuai §2
   (harga: Binance + CoinGecko; bola: Lega Serie A + FBref/Sky).
   Simpan tautan + tangkapan layar + angka + timestamp ke
   `RESOLUTION_LOG.md` SEBELUM mengirim tx resolve.
3. Umumkan hasil yang akan di-resolve + bukti (di repo / ke user)
   dan beri **jendela dispute 1 jam**: kalau ada yang menunjukkan
   bukti bertentangan dari sumber yang disepakati di §2, JEDA dan
   periksa ulang. Tidak ada dispute on-chain — jendela ini adalah
   proses sosial, dan harus ditulis apa adanya ke juri.
4. Kirim `resolveMarket` (atau `resolveGroup` + cascade) dari
   builder wallet, HTTP-only. Simpan signature.
5. Verifikasi on-chain: `fetchMarket` → `winningSide` sesuai,
   atau `fetchGroup` → `winningLeg` sesuai. Catat di
   `RESOLUTION_LOG.md` (market, hasil, sumber, sig, slot).
6. Pengguna claim sendiri via frontend (`claimWinnings`,
   1 mUSDC per winning token). Builder tidak meng-claim-kan
   untuk orang lain.

## 4. Kalau hasil tidak bisa diverifikasi

- **Jangan tebak, jangan resolve.** Market dibiarkan `winningSide 0`
  dan dicatat di `RESOLUTION_LOG.md` sebagai "unresolved — bukti
  tidak cukup", lengkap dengan apa yang dicoba.
- Kalau dua sumber bertentangan (mis. harga penutupan berada tepat
  di kedua sisi strike pada dua sumber), ambil sumber KETIGA
  (CoinGlass untuk harga, ESPN/SofaScore untuk bola). Kalau masih
  bertentangan, jangan resolve.
- Ini lebih baik daripada resolve yang salah: satu resolve salah
  merusak kepercayaan seluruh produk, sementara satu market yang
  tidak di-resolve hanya kehilangan satu pasar.

## 5. Harga referensi yang tercatat (30 Nov 2026, ~13:00 WIB)

| Aset | Harga | Sumber + waktu |
| --- | --- | --- |
| BTC | ~$60.091 USDT | Finnhub/Binance, 30 Nov 05:58 UTC |
| BTC (penguat) | $60.332 / $60.440 / $60.406 | MetaMask/CoinGecko 05:23 UTC; Faro 02:57 UTC; AtomicWallet 04:03 UTC |
| SOL | ~$71,93 USDT | Finnhub/Binance, 30 Nov 05:55 UTC |
| SOL (penguat) | $71,84–$71,96 | CoinGlass, CryptoSlate, CoinLore, 03:08–05:59 UTC |

Catatan: angka-angka di atas adalah snapshot saat pembuatan M2/M3,
bukan harga "resmi" resolusi. Resolusi selalu memakai data pada
`endTs` dari sumber yang disepakati (§2), dibandingkan dengan harga
pada timestamp pembuatan dari SUMBER YANG SAMA.

## 6. Rencana oracle (di luar hackathon — ide resmi kit §7)

- Adapter Pyth / Switchboard untuk market "SOL > $X per tanggal":
  harga penutupan diambil dari price feed on-chain, bukan dari
  keputusan manual creator. Ini menghilangkan titik sentralisasi
  terbesar Kilat Market dan merupakan pekerjaan lanjutan yang paling
  bernilai setelah hackathon.
- Berikutnya: jendela dispute on-chain + resolver multisig / AI,
  lalu keeper multi-outcome coherence (menjaga probabilitas grup
  berjumlah 1 antar trade).
