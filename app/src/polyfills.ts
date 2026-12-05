/**
 * Polyfill Buffer — WAJIB dimuat SEBELUM kode Solana apa pun.
 *
 * Gotcha kit pm-AMM (hackathon.md §6): menaruh `globalThis.Buffer = Buffer`
 * di atas main.tsx TIDAK cukup karena ESM imports di-hoist — kode Solana
 * sudah termuat duluan. Karena itu file ini modulnya sendiri, diimpor
 * pertama di main.tsx, dan App dimuat secara dinamis sesudahnya.
 */
import { Buffer } from "buffer";

if (typeof globalThis.Buffer === "undefined") {
  globalThis.Buffer = Buffer;
}
