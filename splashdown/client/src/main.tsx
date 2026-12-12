import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { useSettingsStore } from './state/settingsStore';
import { inputState } from './engine/inputState';

if (import.meta.env.DEV) {
  // Dev-only debug bridge so settings can be exercised before the Display
  // settings screen (task #15) exists. Not shipped in production builds.
  (window as any).__SD_DEBUG_SET_DISPLAY__ = (patch: Parameters<ReturnType<typeof useSettingsStore.getState>['setPendingDisplay']>[0]) => {
    useSettingsStore.getState().setPendingDisplay(patch);
    useSettingsStore.getState().apply(15000);
    useSettingsStore.getState().confirmKeep();
  };
  (window as any).__SD_DEBUG_SET_GRAPHICS__ = (patch: Parameters<ReturnType<typeof useSettingsStore.getState>['setPendingGraphics']>[0]) => {
    useSettingsStore.getState().setPendingGraphics(patch);
    useSettingsStore.getState().apply(15000);
    useSettingsStore.getState().confirmKeep();
  };
  // Movement/look are gated on real browser Pointer Lock, which headless/automated
  // browsers can't engage. Exposing the raw input singleton lets automated QA
  // (e.g. Playwright) drive movement directly without a real pointer-lock grant.
  (window as any).__SD_DEBUG_INPUT__ = inputState;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
