import { SAVE_KEY } from "./constants";
import type { SaveData } from "./types";
import { FISH_LIST } from "./fish";

function defaultSave(): SaveData {
  return {
    best: 0,
    coins: 0,
    unlocked: [FISH_LIST[0].id],
    selectedFish: FISH_LIST[0].id,
    musicOn: true,
    sfxOn: true,
    quality: "high",
    totalRuns: 0,
  };
}

let cache: SaveData | null = null;

function clampSave(raw: Partial<SaveData>): SaveData {
  const d = defaultSave();
  const validIds = new Set(FISH_LIST.map((f) => f.id));
  return {
    best: typeof raw.best === "number" && raw.best >= 0 ? Math.floor(raw.best) : d.best,
    coins: typeof raw.coins === "number" && raw.coins >= 0 ? Math.floor(raw.coins) : d.coins,
    unlocked: Array.isArray(raw.unlocked) && raw.unlocked.length
      ? Array.from(new Set(raw.unlocked.filter((id) => validIds.has(id)))).concat(
          validIds.has(FISH_LIST[0].id) && !raw.unlocked.includes(FISH_LIST[0].id) ? [FISH_LIST[0].id] : []
        )
      : d.unlocked,
    selectedFish: typeof raw.selectedFish === "string" && validIds.has(raw.selectedFish) ? raw.selectedFish : d.selectedFish,
    musicOn: typeof raw.musicOn === "boolean" ? raw.musicOn : d.musicOn,
    sfxOn: typeof raw.sfxOn === "boolean" ? raw.sfxOn : d.sfxOn,
    quality: raw.quality === "low" ? "low" : "high",
    totalRuns: typeof raw.totalRuns === "number" && raw.totalRuns >= 0 ? Math.floor(raw.totalRuns) : d.totalRuns,
  };
}

export function loadSave(): SaveData {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      cache = defaultSave();
      return cache;
    }
    const parsed = JSON.parse(raw);
    cache = clampSave(parsed && typeof parsed === "object" ? parsed : {});
  } catch {
    // Corrupt or inaccessible storage (private mode, quota, etc.) — fall back
    // to defaults rather than crashing the game.
    cache = defaultSave();
  }
  return cache;
}

export function writeSave(partial: Partial<SaveData>): SaveData {
  const next = clampSave({ ...loadSave(), ...partial });
  cache = next;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable/full: keep playing with the in-memory copy.
  }
  return next;
}

export function resetSave(): SaveData {
  cache = defaultSave();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(cache));
  } catch {
    /* ignore */
  }
  return cache;
}
