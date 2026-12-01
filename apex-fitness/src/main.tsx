import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { startQuality } from "./perf";
import "./index.css";

// Set the render tier (data-quality) before React paints so the first frame already uses the right costs.
startQuality();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Installable + offline: register the service worker in production builds only.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      /* offline support is a bonus; ignore failures */
    });
  });
}
