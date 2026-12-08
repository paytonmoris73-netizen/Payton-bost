import type { PersistStorage, StorageValue } from "zustand/middleware";

/**
 * localStorage adapter for the persisted store. Writes are coalesced (one flush
 * ~300ms after the last change, plus a flush on hide/close) so a burst of
 * updates — typing a note, flipping flashcards — doesn't stall the main thread.
 */
const DELAY_MS = 300;
let saveFailed = false;
export function didSaveFail(): boolean {
  return saveFailed;
}

export function debouncedStorage<S>(): PersistStorage<S> {
  let pending: { name: string; value: StorageValue<S> } | null = null;
  let timer = 0;

  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    if (!pending) return;
    const { name, value } = pending;
    pending = null;
    try {
      localStorage.setItem(name, JSON.stringify(value));
      saveFailed = false;
    } catch {
      // Storage full or blocked (private mode). Never pretend it saved.
      saveFailed = true;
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
