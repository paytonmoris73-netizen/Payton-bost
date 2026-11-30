import type { PersistStorage, StorageValue } from "zustand/middleware";
import { notify } from "./ui";

/**
 * localStorage adapter for the persisted store.
 *
 * zustand's default adapter JSON-stringifies the whole state and writes it synchronously on every update,
 * which stalls the main thread once the history grows (and every water tap / set completion triggers it).
 * This one coalesces writes: the latest state is serialised once, shortly after the burst of updates ends,
 * and always flushed when the page is hidden or closed so nothing is lost.
 */
const DELAY_MS = 300;

export function debouncedStorage<S>(): PersistStorage<S> {
  let pending: { name: string; value: StorageValue<S> } | null = null;
  let timer = 0;
  let warned = false;

  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    if (!pending) return;
    const { name, value } = pending;
    pending = null;
    try {
      localStorage.setItem(name, JSON.stringify(value));
      warned = false;
    } catch {
      // Storage full or blocked. Never pretend it saved.
      if (!warned) {
        warned = true;
        notify("Couldn't save to this device (storage is full or blocked). Export a backup from Profile → Settings.", "error");
      }
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }

  return {
    getItem: (name) => {
      try {
        const raw = localStorage.getItem(name);
        return raw ? (JSON.parse(raw) as StorageValue<S>) : null;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      pending = { name, value };
      if (!timer) timer = window.setTimeout(flush, DELAY_MS);
    },
    removeItem: (name) => {
      pending = null;
      clearTimeout(timer);
      timer = 0;
      try {
        localStorage.removeItem(name);
      } catch {
        /* ignore */
      }
    },
  };
}
