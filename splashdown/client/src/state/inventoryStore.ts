import { create } from 'zustand';
import { createDefaultProfile, defaultLoadout, type PlayerProfile, type WeaponId, type WeaponLoadout } from '@splashdown/shared';

interface InventoryState {
  profile: PlayerProfile;
  setProfile: (p: PlayerProfile) => void;
  applyXpGain: (weaponId: WeaponId, amount: number, totalXp: number, masteryXp: number) => void;
  applyWeaponUnlocked: (weaponId: WeaponId) => void;
  applySkinUnlocked: (weaponId: WeaponId, skinId: string) => void;
  applyLoadoutUpdated: (weaponId: WeaponId, loadout: WeaponLoadout) => void;
  setEquippedWeapon: (weaponId: WeaponId) => void;
  getLoadout: (weaponId: WeaponId) => WeaponLoadout;
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  profile: createDefaultProfile('local', 'Player'),

  setProfile: (p) => set({ profile: p }),

  applyXpGain: (weaponId, _amount, totalXp, masteryXp) =>
    set((s) => ({
      profile: {
        ...s.profile,
        xp: totalXp,
        weaponMasteryXp: { ...s.profile.weaponMasteryXp, [weaponId]: masteryXp },
      },
    })),

  applyWeaponUnlocked: (weaponId) =>
    set((s) => ({
      profile: {
        ...s.profile,
        unlockedWeapons: s.profile.unlockedWeapons.includes(weaponId)
          ? s.profile.unlockedWeapons
          : [...s.profile.unlockedWeapons, weaponId],
      },
    })),

  applySkinUnlocked: () => {
    // Skin availability is derived from mastery XP (see shared/skins.ts), so
    // unlock notifications don't need to mutate stored state — they only
    // drive the toast/UI celebration in useNetSync.
  },

  applyLoadoutUpdated: (weaponId, loadout) =>
    set((s) => ({
      profile: { ...s.profile, loadouts: { ...s.profile.loadouts, [weaponId]: loadout } },
    })),

  setEquippedWeapon: (weaponId) =>
    set((s) => ({ profile: { ...s.profile, equippedWeapon: weaponId } })),

  getLoadout: (weaponId) => get().profile.loadouts[weaponId] ?? defaultLoadout(),
}));
