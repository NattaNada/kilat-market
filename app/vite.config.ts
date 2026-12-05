import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: {
    // Beberapa lib Solana masih mengacu ke `global` / `process.env`.
    global: "globalThis",
  },
});
