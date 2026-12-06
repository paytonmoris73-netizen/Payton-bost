import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// VITE_HASH_ROUTER builds a single-file preview (no service worker there).
const preview = !!process.env.VITE_HASH_ROUTER;

export default defineConfig({
  plugins: [
    react(),
    !preview &&
      VitePWA({
        registerType: "autoUpdate", // new versions install in the background and apply on next launch
        injectRegister: "auto",
        includeAssets: ["icons/apple-touch-icon.png", "icons/favicon-32.png"],
        manifest: {
          id: "/",
          name: "Crunch Social",
          short_name: "Crunch Social",
          description: "Food Shorts, cooking videos, posts, stories and communities. Every one of them cookable.",
          start_url: "/",
          scope: "/",
          display: "standalone",
          display_override: ["window-controls-overlay", "standalone"],
          orientation: "any",
          background_color: "#0f0f0f",
          theme_color: "#0f0f0f",
          categories: ["food", "social", "lifestyle"],
          icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
          shortcuts: [
            { name: "Shorts", url: "/shorts", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
            { name: "Create", url: "/create/short", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
            { name: "Messages", url: "/messages", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          ],
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,png,svg,ico,webmanifest,woff2}"],
          navigateFallback: "/index.html",
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            { urlPattern: ({ url }) => url.pathname.startsWith("/api/"), handler: "NetworkOnly" },
          ],
        },
      }),
  ],
  server: { port: 5175 },
  build: {
    outDir: "dist", emptyOutDir: true, target: "es2020", cssCodeSplit: true,
    rollupOptions: { output: { manualChunks: { vendor: ["react", "react-dom", "react-router-dom", "zustand"] } } }, // stable vendor chunk: stays cached across deploys
  },
});
