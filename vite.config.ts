import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
    // BunnyX is the root page; LifeFlow is a second entry served at /lifeflow.html.
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        lifeflow: resolve(__dirname, "lifeflow.html"),
      },
    },
  },
});
