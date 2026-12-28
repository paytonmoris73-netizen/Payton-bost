import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BRAND } from "./brand";
import { App } from "./App";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";

document.title = BRAND.documentTitle;
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
