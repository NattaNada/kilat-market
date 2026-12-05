/**
 * Registry market Kilat — market yang dibuat oleh builder wallet Kilat
 * lewat `quickstart-test/create-kilat-market.cjs` dan
 * `quickstart-test/create-kilat-2-3-group.cjs`.
 *
 * LIVE 30 Nov 2026 12:52 WIB — market pertama terverifikasi on-chain:
 * marketId 45304788791750, PDA 9MYoa1AxaJizhfPxdt8AMyZ6MY4BDdRSSTmh8kBKrBUB,
 * create sig 5L7EfgNnZx2Pce5oCKYjDz2M8CH1M4pskvhYCUnsQTjXnDvH1jDh3zzyPuYcVkjegozQqwaVxae51J28D5BUE1Tf
 *
 * LIVE 30 Nov 2026 ~13:01 WIB — market 2 + 3 + grup bola, terverifikasi
 * on-chain via getAccountInfo (semua milik program pm-AMM):
 * - M2 "Will SOL rise in the next hour?" marketId 66596283566285,
 *   PDA BoMP1e7UsFrrVfqnZjU9Ys8VbuzvGm9DPoNU4U3ZMNTi
 * - M3 "Will BTC close above $61,000 tomorrow?" marketId 116879992506907,
 *   PDA 8Hm3x6zYmrPCy68pcmNGFjYT4TdtgNrnK7XcA7NKR7JP
 * - G1 "Inter vs Genoa — Coppa Italia" groupId 84559520885117,
 *   PDA AYUZcFGgVpQsXPEKEoXtyhzybc2g7RX6zR3nqWMcgCus
 *   (leg PDAs di KILAT_GROUPS; UI grup BELUM di-wire ke App — daftar
 *   market binary di bawah ini yang tampil di frontend v1.)
 */
export interface KilatMarketEntry {
  /** PDA market (base58), dari kilat-market-*.json. */
  pda: string;
  /** Nama market, sama persis dengan yang dibuat on-chain. */
  name: string;
}

export const KILAT_MARKETS: KilatMarketEntry[] = [
  {
    pda: "9MYoa1AxaJizhfPxdt8AMyZ6MY4BDdRSSTmh8kBKrBUB",
    name: "Will BTC rise in the next hour?",
  },
  {
    pda: "BoMP1e7UsFrrVfqnZjU9Ys8VbuzvGm9DPoNU4U3ZMNTi",
    name: "Will SOL rise in the next hour?",
  },
  {
    pda: "8Hm3x6zYmrPCy68pcmNGFjYT4TdtgNrnK7XcA7NKR7JP",
    name: "Will BTC close above $61,000 tomorrow?",
  },
];

export interface KilatGroupLeg {
  legIndex: number;
  legName: string;
  marketPda: string;
}

export interface KilatGroupEntry {
  groupPda: string;
  name: string;
  legs: KilatGroupLeg[];
}

/** Grup multi-outcome Kilat (leg = binary market per outcome). */
export const KILAT_GROUPS: KilatGroupEntry[] = [
  {
    groupPda: "AYUZcFGgVpQsXPEKEoXtyhzybc2g7RX6zR3nqWMcgCus",
    name: "Inter vs Genoa — Coppa Italia",
    legs: [
      { legIndex: 0, legName: "Inter win", marketPda: "7cYpRyoLo4qXM7NEgaLtaz5tGdpki7h4MWysa2tByDzJ" },
      { legIndex: 1, legName: "Draw", marketPda: "84UmL3kAe9rtmpMGXW8t8VCVAfUdmddHfJekVWCeNG1z" },
      { legIndex: 2, legName: "Genoa win", marketPda: "HgRzKwNhMYQsBAvL2ioQ1MQrBUGWuZ6K8SVSJEsaL2Ft" },
    ],
  },
];
