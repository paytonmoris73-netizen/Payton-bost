import { create } from 'zustand';
import type { NetPlayerState, WeaponId } from '@splashdown/shared';

interface PlayerState {
  selfId: string | null;
  health: number;
  equippedWeapon: WeaponId;
  moving: boolean;
  sprinting: boolean;
  grounded: boolean;
  remotePlayers: Record<string, NetPlayerState>;
  setSelfId: (id: string) => void;
  setHealth: (h: number) => void;
  setEquippedWeapon: (w: WeaponId) => void;
  setMoving: (m: boolean) => void;
  setSprinting: (s: boolean) => void;
  setGrounded: (g: boolean) => void;
  upsertRemote: (p: NetPlayerState) => void;
  patchRemote: (id: string, patch: Partial<NetPlayerState>) => void;
  removeRemote: (id: string) => void;
  setRemotes: (players: NetPlayerState[]) => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  selfId: null,
  health: 100,
  equippedWeapon: 'water_blaster',
  moving: false,
  sprinting: false,
  grounded: true,
  remotePlayers: {},
  setSelfId: (id) => set({ selfId: id }),
  setHealth: (h) => set({ health: h }),
  setEquippedWeapon: (w) => set({ equippedWeapon: w }),
  setMoving: (m) => set({ moving: m }),
  setSprinting: (s) => set({ sprinting: s }),
  setGrounded: (g) => set({ grounded: g }),
  upsertRemote: (p) => set((s) => ({ remotePlayers: { ...s.remotePlayers, [p.id]: p } })),
  patchRemote: (id, patch) =>
    set((s) => (s.remotePlayers[id] ? { remotePlayers: { ...s.remotePlayers, [id]: { ...s.remotePlayers[id], ...patch } } } : s)),
  removeRemote: (id) =>
    set((s) => {
      const next = { ...s.remotePlayers };
      delete next[id];
      return { remotePlayers: next };
    }),
  setRemotes: (players) => set({ remotePlayers: Object.fromEntries(players.map((p) => [p.id, p])) }),
}));
