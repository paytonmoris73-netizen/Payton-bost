import { create } from 'zustand';
import { DEFAULT_MAP_ID, getMapDefinition } from '../engine/maps/registry';

const STORAGE_KEY = 'splashdown_selected_map_v1';

function loadInitialMapId(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return getMapDefinition(stored).id;
  } catch {
    // localStorage unavailable (private mode, etc) — fall back to default.
  }
  return DEFAULT_MAP_ID;
}

interface MapStore {
  selectedMapId: string;
  selectMap: (id: string) => void;
}

export const useMapStore = create<MapStore>((set) => ({
  selectedMapId: loadInitialMapId(),
  selectMap: (id) => {
    const resolved = getMapDefinition(id).id;
    set({ selectedMapId: resolved });
    try {
      localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // Best-effort persistence only.
    }
  },
}));
