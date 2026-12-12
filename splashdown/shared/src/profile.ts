import type { WeaponId } from './weaponIds.js';

export interface WeaponLoadout {
  skinId: string;
  trailColorId: string;
  killEffectId: string;
  charmId: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  xp: number;
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  loadouts: Record<WeaponId, WeaponLoadout>;
  weaponMasteryXp: Record<WeaponId, number>;
  stats: { shotsFired: number; hits: number; kills: number; deaths: number };
}

export function defaultLoadout(): WeaponLoadout {
  return { skinId: 'default', trailColorId: 'cyan', killEffectId: 'splash', charmId: 'none' };
}

export function createDefaultProfile(id: string, name: string): PlayerProfile {
  return {
    id,
    name,
    xp: 0,
    unlockedWeapons: ['water_blaster'],
    equippedWeapon: 'water_blaster',
    loadouts: {} as Record<WeaponId, WeaponLoadout>,
    weaponMasteryXp: {} as Record<WeaponId, number>,
    stats: { shotsFired: 0, hits: 0, kills: 0, deaths: 0 },
  };
}
