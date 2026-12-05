# SETUP_LOG — Kilat Market Day 0 (30 Nov 2026)

> Devnet only. File ini berisi PUBKEY saja — **tidak ada secret key di sini**.
> Semua angka di bawah diverifikasi on-chain via RPC `https://api.devnet.solana.com`
> (HTTP JSON-RPC), bukan dari klaim script.

## 1. Wallet builder (satu-satunya)

- Pubkey: `ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY`
- File: `quickstart-test/devnet-wallet.json` (chmod 600, dibuat quickstart 30 Nov 2026 ~12:42 WIB)
- Secret key TIDAK ditulis di log ini / chat mana pun.

## 2. Faucet pm-AMM — ✅ BERHASIL (mUSDC), ❌ 0 SOL

- Request: `POST https://pm-amm-devnet.vercel.app/api/faucet {"wallet":"ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY"}` (via quickstart `index.cjs`, 30 Nov ~12:43 WIB)
- Tx signature: `3Hhwgks9kpw1kubYMHUVRdbgwkULaxhmHMEuM2mTX6fxG9xjnScdjgWBcKk8fNTSdNxofbnb4nmW5eEJwxvHhS7F`
- Status on-chain (via `getSignatureStatuses`, searchTransactionHistory): `finalized`, `err: null`, slot `527845274`
- Isi tx (via `getTransaction`): membuat mUSDC ATA + mint 1.000 mUSDC. **Tidak ada transfer SOL ke wallet** (rent ATA 1.488.440 lamports dibayar dari wallet faucet `EftrgEw3B744jSihxjrWcX7pW7Y6WTxBJw7RhrGbU2vi`).
- mUSDC ATA: `51b5fTQJ7hKPyDCKfbDxmZWj2RVvmWXPmFqDLGKNfUGA`
- Saldo terverifikasi (slot 527845447): **1.000 mUSDC** (`amount: 1000000000`, 6 decimals)
- Saldo SOL terverifikasi (slot 527845444): **0 SOL**
- Explorer: https://solscan.io/account/ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY?cluster=devnet

## 3. Quickstart resmi — ❌ GAGAL di langkah konfirmasi (bukan di chain)

- Command: `cd quickstart-test && npm install && node index.cjs` — install OK (81 packages).
- Error persis:
  ```
  TransactionExpiredTimeoutError: Transaction was not confirmed in 30.00 seconds. It is unknown if it succeeded or failed. Check signature 3Hhwgks9kpw1kubYMHUVRdbgwkULaxhmHMEuM2mTX6fxG9xjnScdjgWBcKk8fNTSdNxofbnb4nmW5eEJwxvHhS7F using the Solana Explorer or CLI tools.
      at Connection.confirmTransactionUsingLegacyTimeoutStrategy ...
      at async ensureUsdc (index.cjs:83:3)
  ```
- Akar masalah (terverifikasi): websocket devnet di VM ini rusak — log penuh `ws error: write EPROTO ...:error:0A00010B:SSL routines:tls_validate_record_header:wrong version number`. `confirmTransaction`/`sendAndConfirm` memakai websocket, jadi timeout walau tx sudah `finalized` (lihat §2 — tx faucet SUKSES).
- Dampak: quickstart berhenti sebelum `ensureSol` + `createMarket`. Tidak ada market yang dibuat dari run ini.

## 4. Airdrop SOL publik — ❌ DITUTUP

- Percobaan: `node airdrop-sol.cjs` (script HTTP-only, `requestAirdrop` 1 SOL + polling `getSignatureStatuses`, tanpa websocket).
- Error persis:
  ```
  AIRDROP_FAILED: 410 Gone:  {"jsonrpc":"2.0","error":{"code": 410, "message":"The RPC faucet is closed on this cluster. Request test SOL at https://faucet.solana.com"}, "id": "323df78e-4a28-4d3c-b93d-3c07c4be2bf7"}
  ```
- Sesuai instruksi: TIDAK di-loop. Satu percobaan, berhenti.

## 5. Market pertama Kilat — ⏳ BLOCKED (bukan gagal, belum bisa jalan)

- Script siap: `quickstart-test/create-kilat-market.cjs` (syntax OK, `node --check` lolos).
- Market yang akan dibuat: **"Will BTC rise in the next hour?"** — binary, `durationSecs: 3600`, `initialPriceBps: 5000` (50%), deposit likuiditas 50 mUSDC, beli YES 5 mUSDC.
- Script memakai `client.ix.*` + `sendRawTransaction` + polling HTTP (workaround §3), marketId random 48-bit dibuat di script sehingga PDA diketahui sebelum kirim. Fail-fast: cek saldo dulu, tidak kirim tx kalau SOL < 0,05.
- Dry-run 30 Nov ~12:47 WIB:
  ```
  wallet ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY | SOL 0.000
  FAILED: need >= 0.05 devnet SOL to create a market, have 0. Get some at https://faucet.solana.com (paste the pubkey above) and re-run.
  ```
- **Market PDA: BELUM ADA** (belum ada tx create). Jangan klaim market live sebelum script di atas sukses dan PDA terverifikasi via `fetchMarket` + Solscan.
- Perintah saat SOL sudah ada: `cd ~/workspace/solana-kilat-market/quickstart-test && node create-kilat-market.cjs` → output `kilat-market-1.json` (marketId, PDA, signatures).

## 6. Kit diunduh (untuk frontend Day 1)

- `kit/hackathon.md` (190 baris, dibaca penuh), `kit/burner.ts`, `kit/useBurnerWallet.ts`, `kit/burner-README.md`, `kit/pm-amm-helpers.ts` (exports: `marketState`, `quoteSwap`, `minOutput`, `fetchMarkets`)
- SDK terinstal di `quickstart-test/node_modules`: `@pm-amm/sdk`, `@solana/web3.js`, `@anchor-lang/core`, `@solana/spl-token`
- Konstanta terverifikasi dari kit + SDK: program `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`, mUSDC mint `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ`, `PROTOCOL_DAO 4qXyczAr5DuBVaHUwmZT5Xt6hgQ6RwqBYcFGtrv8QEph`, `CU.HEAVY = 1.400.000`, fee swap 2% (50% protokol / 50% creator).

## 7. Yang BERHASIL vs BELUM

| Item | Status |
|---|---|
| Workspace + README | ✅ |
| Devnet wallet builder (1 wallet) | ✅ `ERefAdBb...yUnY` |
| Faucet 1.000 mUSDC (on-chain finalized) | ✅ sig `3Hhwgks9...vHhS7F`, slot 527845274 |
| Quickstart `npm install` | ✅ 81 packages |
| Script market Kilat HTTP-only (syntax + fail-fast teruji) | ✅ |
| Burner kit + helpers diunduh | ✅ |
| Devnet SOL untuk fee market (~0,05 SOL) | ❌ 0 SOL — faucet pm-AMM beri 0, airdrop RPC 410 Gone |
| Market pertama LIVE di devnet | ⏳ BLOCKED oleh SOL |
| Beli YES + verifikasi harga/posisi | ⏳ menunggu market |

## 8. Langkah berikutnya (butuh parent agent / browser — subagent ini tidak bisa)

1. **Isi SOL devnet ke wallet builder** — salah satu:
   a. Buka https://faucet.solana.com di browser, paste pubkey `ERefAdBbMnktPzCumYcsvwdvbZNfjez9oerZf6X6yUnY`, klaim (butuh interaksi browser/captcha, tidak bisa headless).
   b. ATAU tunggu 1 Des (hackathon mulai) lalu klaim ulang faucet pm-AMM — limit 1 klaim/jam/wallet, klaim terakhir ~12:43 WIB 30 Nov; drip SOL "selama hackathon" mungkin baru aktif saat itu. Perlu dicoba, tidak dijamin.
   c. ATAU minta 0,2 devnet SOL ke organiser via Telegram @mathis_btc.
2. Setelah SOL ≥ 0,05 terverifikasi (`getBalance` > 0): jalankan `node create-kilat-market.cjs` di `quickstart-test/`, verifikasi PDA di Solscan devnet, update SETUP_LOG §5.
3. Lanjut Day 1 (1 Des): frontend Vite + burner wallet + daftar market.

## 9. Market 2 + 3 + grup bola — ✅ LIVE 30 Nov 2026 ~13:01 WIB

Script: `quickstart-test/create-kilat-2-3-group.cjs` (HTTP-only, pola sama
seperti `create-kilat-market.cjs`; grup direplikasi dari `flows.createGroup`
di SDK karena `send.*`/`flows.*` timeout di websocket VM — 1 tx init grup
+ 1 tx per leg: initializeMarket + depositLiquidity + attachLegToGroup).
Jalan 33 detik, 8 tx, exit 0.

Saldo sebelum (slot 527849196/201): **9,9616 SOL · 945,05 mUSDC**.
Saldo sesudah: **9,7721 SOL · 775,15 mUSDC** (pakai 0,1895 SOL + 169,90 mUSDC).

Harga referensi saat pembuatan (sumber publik, 30 Nov ~13:00 WIB):
- BTC ~$60.091 USDT (Finnhub/Binance, 05:58 UTC); penguat $60.332
  (MetaMask/CoinGecko 05:23 UTC), $60.440 (Faro), $60.406 (AtomicWallet).
  Strike M3 $61.000 = kelipatan $1.000 terdekat di atas harga saat itu.
- SOL ~$71,93 USDT (Finnhub/Binance, 05:55 UTC); penguat $71,84–$71,96
  (CoinGlass, CryptoSlate, CoinLore).

### M2 — "Will SOL rise in the next hour?"
- marketId 66596283566285, PDA `BoMP1e7UsFrrVfqnZjU9Ys8VbuzvGm9DPoNU4U3ZMNTi`
- endTs 2026-11-30T07:00:42Z (14:00 WIB), 3600s, 50 mUSDC, beli YES 5 → 9,512016 YES, YES 53,03%
- create `2YfpaTqECwBZLfKXgD3WztwPeabNePCtmP49xk7rNBEZXZKy16aLDCtA9nGJcfS2tBsrxQufY9ugR81MCYrCR4R`
- swap `thAzcVjsS8NZV5PASfkTk9SEebw5axwuRMbCE4bPzEiMcJ6QMZvBoKYqeAbxmnCvX9u7VP1rZcPP2n2E1ZrpjUX`
- Link: https://pm-amm-devnet.vercel.app/market/66596283566285

### M3 — "Will BTC close above $61,000 tomorrow?"
- marketId 116879992506907, PDA `8Hm3x6zYmrPCy68pcmNGFjYT4TdtgNrnK7XcA7NKR7JP`
- endTs 2026-12-01T00:00:00Z (07:00 WIB 1 Des = daily close UTC 30 Nov), 50 mUSDC, beli YES 5 → 9,512121 YES, YES 53,02%
- create `2HMgiAdPzorsDhSt8tsJzBEnTsSouSLomQCUB3uJFsUNcGUQ5ftZaV3xBFXSCPefu8A1q6m15KFx6iH3uZzDdvW4`
- swap `2fjp2bYv7om3JxWsfehuEoRrcMGbNiRoQkgwcNaNfvuR9vMDqXH3MaaurMoBr8W7PLRXq86z3H7nDqJRAArfQ8Co`
- Link: https://pm-amm-devnet.vercel.app/market/116879992506907

### G1 — "Inter vs Genoa — Coppa Italia" (grup 3 legs, 20 mUSDC/leg)
- groupId 84559520885117, PDA `AYUZcFGgVpQsXPEKEoXtyhzybc2g7RX6zR3nqWMcgCus`
- group sig `42iNGuPfdr7WoeD1SyvnHpKYctZbKFkc3ZGSFyJ1dfWFGbozqYLM3Sky9aG2Sj2iwDJwWXu9ubadc2XpZc2vkh9h`
- endTs 2026-12-01T22:00:00Z (05:00 WIB 2 Des, ~2 jam setelah kickoff 20:00 UTC 1 Des)
- Kickoff terverifikasi 3 sumber: OneFootball (2026-12-01T20:00:00Z),
  FBref (1 Des 20:00), Sky Sports (1 Des 8:00pm). Coppa Italia 16 besar.
- Leg 0 "Inter win" marketId 176011334214632, PDA `7cYpRyoLo4qXM7NEgaLtaz5tGdpki7h4MWysa2tByDzJ`, sig `23XrnQJpXp9SHJfe7Ggedtb35HNJ3g3gVAjWq4k6Ay2zTCyCdLP5hVqCw2g3FdaNBPzpzV4qUiffRUZznkUuVQqg`
- Leg 1 "Draw" marketId 163971733895703, PDA `84UmL3kAe9rtmpMGXW8t8VCVAfUdmddHfJekVWCeNG1z`, sig `3RzZ1YAjrcEQ1ZfhZ8zGYiNatWwo9AwR33nmXEb2THhZbsXqcxDhiMrKAnmRARFJdUpu9YxF2S3que1ymUfQdd7D`
- Leg 2 "Genoa win" marketId 65550598100662, PDA `HgRzKwNhMYQsBAvL2ioQ1MQrBUGWuZ6K8SVSJEsaL2Ft`, sig `Fw71ieHhsuYDoyPf5vbefPB1LkLBMtB7kd7TeaTnVkxB6ZiS2QVNevCNfqu64BFujrdhdzg6oEzJ5UM3718LEFW`
- Seed tiap leg 3333 bps (1/3).

### Verifikasi independen (getAccountInfo, 30 Nov ~13:05 WIB)
Semua 6 akun EXISTS dan `owner = GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`
(program pm-AMM): M2 + M3 (2.900.680 lamports tiap market), grup
(6.685.280 lamports), 3 leg (2.900.680 lamports tiap leg).
Status market saat dicek: M1 YES 53,03% `winningSide 0`, berakhir 51 menit
lagi (13:52 WIB); M2 YES 53,03% `winningSide 0`; M3 YES 53,02%
`winningSide 0`; grup `winningLeg 255` (belum ada pemenang).

### File yang ditambah/diubah
- `quickstart-test/create-kilat-2-3-group.cjs`, `kilat-market-2.json`,
  `kilat-market-3.json`, `kilat-group-1.json`
- `app/src/lib/kilatMarkets.ts` — M2 + M3 masuk `KILAT_MARKETS`,
  grup masuk `KILAT_GROUPS` (UI grup belum di-wire ke App)
- `RESOLVER.md` — desain resolusi (TIDAK dieksekusi): otoritas builder,
  aturan menang per market, prosedur 2 sumber + jendela dispute 1 jam,
  rencana oracle Pyth. **M1 TIDAK di-resolve di run ini** — berakhir
  ~13:52 WIB, resolve hanya setelah endTs dan hanya kalau naik/turun
  BTC terverifikasi dari 2 sumber.
