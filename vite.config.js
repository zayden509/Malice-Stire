import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `npm run build:preview` fè yon vèsyon apèsi ki pa bezwen Firebase (done egzanp nan navigatè a).
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === "demo" ? "./" : "/",
  // Vèsyon apèsi a mete tout imaj yo andedan paj la (yon sèl fichye)
  build: { target: "es2020", outDir: mode === "demo" ? "dist-preview" : "dist", assetsInlineLimit: mode === "demo" ? 1e7 : 4096 },
  resolve: {
    alias: {
      "@backend": fileURLToPath(new URL(mode === "demo" ? "./src/backend/demo.js" : "./src/backend/firebase.js", import.meta.url)),
    },
  },
}));
