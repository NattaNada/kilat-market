/**
 * Entry point Kilat Market.
 *
 * Urutan pemuatan disengaja (lihat src/polyfills.ts): polyfill dulu,
 * baru App dimuat dinamis — supaya Buffer sudah ada sebelum modul
 * @solana/web3.js / @anchor-lang/core dievaluasi.
 */
import "./polyfills";

void import("./App").then(({ mount }) => mount());
