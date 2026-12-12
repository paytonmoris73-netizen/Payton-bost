import { create } from 'zustand';
import { WEAPON_DATA, type WeaponId } from '@splashdown/shared';

export interface WeaponRuntime {
  ammo: number;
  reloading: boolean;
  reloadEndsAt: number;
  lastFireAt: number;
  charge: number;
}

function freshRuntime(weaponId: WeaponId): WeaponRuntime {
  return { ammo: WEAPON_DATA[weaponId].stats.ammoCapacity, reloading: false, reloadEndsAt: 0, lastFireAt: -Infinity, charge: 0 };
}

interface WeaponRuntimeState {
  runtimes: Record<string, WeaponRuntime>;
  ensure: (weaponId: WeaponId) => WeaponRuntime;
  setAmmo: (weaponId: WeaponId, ammo: number) => void;
  decrementAmmo: (weaponId: WeaponId, n?: number) => void;
  startReload: (weaponId: WeaponId, durationMs: number) => void;
  completeReload: (weaponId: WeaponId, ammo: number) => void;
  setLastFireAt: (weaponId: WeaponId, t: number) => void;
  setCharge: (weaponId: WeaponId, charge: number) => void;
}

export const useWeaponRuntimeStore = create<WeaponRuntimeState>((set, get) => ({
  runtimes: {},

  ensure: (weaponId) => {
    const existing = get().runtimes[weaponId];
    if (existing) return existing;
    const fresh = freshRuntime(weaponId);
    set((s) => ({ runtimes: { ...s.runtimes, [weaponId]: fresh } }));
    return fresh;
  },

  setAmmo: (weaponId, ammo) =>
    set((s) => ({ runtimes: { ...s.runtimes, [weaponId]: { ...(s.runtimes[weaponId] ?? freshRuntime(weaponId)), ammo } } })),

  decrementAmmo: (weaponId, n = 1) =>
    set((s) => {
      const r = s.runtimes[weaponId] ?? freshRuntime(weaponId);
      return { runtimes: { ...s.runtimes, [weaponId]: { ...r, ammo: Math.max(0, r.ammo - n) } } };
    }),

  startReload: (weaponId, durationMs) =>
    set((s) => ({
      runtimes: {
        ...s.runtimes,
        [weaponId]: { ...(s.runtimes[weaponId] ?? freshRuntime(weaponId)), reloading: true, reloadEndsAt: performance.now() + durationMs },
      },
    })),

  completeReload: (weaponId, ammo) =>
    set((s) => ({
      runtimes: { ...s.runtimes, [weaponId]: { ...(s.runtimes[weaponId] ?? freshRuntime(weaponId)), reloading: false, ammo } },
    })),

  setLastFireAt: (weaponId, t) =>
    set((s) => ({ runtimes: { ...s.runtimes, [weaponId]: { ...(s.runtimes[weaponId] ?? freshRuntime(weaponId)), lastFireAt: t } } })),

  setCharge: (weaponId, charge) =>
    set((s) => ({ runtimes: { ...s.runtimes, [weaponId]: { ...(s.runtimes[weaponId] ?? freshRuntime(weaponId)), charge } } })),
}));
