import { create } from 'zustand';

export type Screen = 'hud' | 'inventory' | 'settings';

interface UiState {
  screen: Screen;
  connected: boolean;
  statusMessage: string | null;
  openInventory: () => void;
  closeInventory: () => void;
  toggleInventory: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  setConnected: (c: boolean) => void;
  flashStatus: (message: string, ms?: number) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  screen: 'hud',
  connected: false,
  statusMessage: null,
  openInventory: () => set({ screen: 'inventory' }),
  closeInventory: () => set({ screen: 'hud' }),
  toggleInventory: () => set({ screen: get().screen === 'inventory' ? 'hud' : 'inventory' }),
  openSettings: () => set({ screen: 'settings' }),
  closeSettings: () => set({ screen: 'hud' }),
  setConnected: (c) => set({ connected: c }),
  flashStatus: (message, ms = 2200) => {
    set({ statusMessage: message });
    window.setTimeout(() => {
      if (get().statusMessage === message) set({ statusMessage: null });
    }, ms);
  },
}));
