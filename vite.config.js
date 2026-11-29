import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `npm run build:preview` fè yon vèsyon apèsi ki pa bezwen Firebase (done egzanp nan navigatè a).
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === "demo" ? "./" : "/",
  build: { target: "es2020", outDir: mode === "demo" ? "dist-preview" : "dist" },
  resolve: {
    alias: {
      "@backend": fileURLToPath(new URL(mode === "demo" ? "./src/backend/demo.js" : "./src/backend/firebase.js", import.meta.url)),
    },
  },
}));
