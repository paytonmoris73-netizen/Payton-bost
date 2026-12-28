import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BRAND } from "./brand";
import { App } from "./App";
import { AuthGate } from "./auth/AuthGate";
import { startCloudSync } from "./data/supabase/cloudSession";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/auth.css";
import "./styles/flat.css";

document.title = BRAND.documentTitle;
startCloudSync(); // no-op unless Supabase is configured
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthGate>
      <App />
    </AuthGate>
  </StrictMode>,
);
