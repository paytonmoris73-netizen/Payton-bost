import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BRAND } from "./brand";
import { App } from "./App";
import { AuthGate } from "./auth/AuthGate";
import { actions, getSnapshot } from "./data/store";
import { startCloudSync } from "./data/supabase/cloudSession";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/auth.css";
import "./styles/nova.css";

document.title = BRAND.documentTitle;

/**
 * Preview builds (VITE_AUTO_DEMO=1) start with clearly labelled demo data so the
 * screens are not empty. Only items flagged `demo` are ever replaced or removed:
 * anything the user entered is left alone. A new DEMO_VERSION refreshes the samples once.
 */
const DEMO_VERSION = "3";
if (import.meta.env.VITE_AUTO_DEMO) {
  try {
    if (localStorage.getItem("lifeflow:demo-offered") !== DEMO_VERSION) {
      const hasDemo = (d: ReturnType<typeof getSnapshot>) =>
        [d.tasks, d.events, d.notes, d.goals, d.habits, d.decks, d.quizzes, d.homework].some((l) => (l as { demo?: boolean }[]).some((x) => x.demo));
      const hadDemo = hasDemo(getSnapshot());
      if (hadDemo) actions.clearDemoData();
      const d = getSnapshot();
      const empty = !d.tasks.length && !d.events.length && !d.notes.length && !d.goals.length && !d.habits.length && !d.decks.length && !d.quizzes.length && !d.homework.length;
      if (empty || hadDemo) actions.loadDemoData();
      localStorage.setItem("lifeflow:demo-offered", DEMO_VERSION);
    }
  } catch {
    /* storage unavailable: the user can still press Load demo data */
  }
}

startCloudSync(); // no-op unless Supabase is configured
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthGate>
      <App />
    </AuthGate>
  </StrictMode>,
);

// Offline app shell + installability. Only in production builds served over HTTPS (or localhost).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./lifeflow-sw.js").catch(() => {
      /* not available here (for example inside an embedded preview); the app still works */
    });
  });
}
