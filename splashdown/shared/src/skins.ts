import type { WeaponId } from './weaponIds.js';
import type { Rarity } from './rarity.js';
import { WEAPON_DATA } from './weaponData.js';

export interface SkinColorSet {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  reservoirColor: string;
  emissiveColor: string;
}

export interface WeaponSkin {
  id: string;
  weaponId: WeaponId;
  name: string;
  rarity: Rarity;
  colors: SkinColorSet;
  unlock: { type: 'default' | 'mastery'; masteryLevel: number; label: string };
}

interface SkinTemplate {
  id: string;
  name: string;
  rarity: Rarity;
  masteryLevel: number;
  colors: SkinColorSet | null;
}

const SKIN_TEMPLATES: SkinTemplate[] = [
  { id: 'default', name: 'Default', rarity: 'common', masteryLevel: 0, colors: null },
  {
    id: 'midnight_tide',
    name: 'Midnight Tide',
    rarity: 'uncommon',
    masteryLevel: 3,
    colors: {
      primaryColor: '#1b1f2e',
      secondaryColor: '#0a1e40',
      accentColor: '#3fd8ff',
      reservoirColor: '#14315c',
      emissiveColor: '#2fd8ff',
    },
  },
  {
    id: 'coral_reef',
    name: 'Coral Reef',
    rarity: 'rare',
    masteryLevel: 6,
    colors: {
      primaryColor: '#fff3ee',
      secondaryColor: '#ff6f59',
      accentColor: '#ffd36f',
      reservoirColor: '#ffb199',
      emissiveColor: '#ff8a5c',
    },
  },
  {
    id: 'prismatic_gold',
    name: 'Prismatic Gold',
    rarity: 'mythic',
    masteryLevel: 10,
    colors: {
      primaryColor: '#fff8e6',
      secondaryColor: '#caa43d',
      accentColor: '#fff1b8',
      reservoirColor: '#f0d98c',
      emissiveColor: '#ffe27a',
    },
  },
];

export function getSkinsForWeapon(weaponId: WeaponId): WeaponSkin[] {
  const weapon = WEAPON_DATA[weaponId];
  return SKIN_TEMPLATES.map((tpl) => ({
    id: `${weaponId}__${tpl.id}`,
    weaponId,
    name: tpl.name,
    rarity: tpl.rarity,
    colors: tpl.colors ?? {
      primaryColor: weapon.visuals.primaryColor,
      secondaryColor: weapon.visuals.secondaryColor,
      accentColor: weapon.visuals.accentColor,
      reservoirColor: weapon.visuals.reservoirColor,
      emissiveColor: weapon.visuals.emissiveColor,
    },
    unlock: {
      type: tpl.masteryLevel === 0 ? 'default' : 'mastery',
      masteryLevel: tpl.masteryLevel,
      label: tpl.masteryLevel === 0 ? 'Unlocked by default' : `Reach weapon mastery level ${tpl.masteryLevel}`,
    },
  }));
}

export const TRAIL_COLORS = [
  { id: 'cyan', name: 'Classic Cyan', color: '#4fe3ff', masteryLevel: 0 },
  { id: 'azure', name: 'Deep Azure', color: '#2f7bff', masteryLevel: 2 },
  { id: 'mint', name: 'Mint Splash', color: '#4affc4', masteryLevel: 4 },
  { id: 'violet', name: 'Violet Surge', color: '#b07bff', masteryLevel: 6 },
  { id: 'gold', name: 'Golden Spray', color: '#ffd05c', masteryLevel: 8 },
  { id: 'prism', name: 'Prism Flow', color: '#ff7bd6', masteryLevel: 10 },
] as const;

export const KILL_EFFECTS = [
  { id: 'splash', name: 'Soak Splash', masteryLevel: 0 },
  { id: 'burst', name: 'Bubble Burst', masteryLevel: 3 },
  { id: 'geyser', name: 'Mini Geyser', masteryLevel: 7 },
  { id: 'rainbow_pop', name: 'Rainbow Pop', masteryLevel: 10 },
] as const;

export const CHARMS = [
  { id: 'none', name: 'None', masteryLevel: 0 },
  { id: 'rubber_duck', name: 'Rubber Duck', masteryLevel: 2 },
  { id: 'droplet_charm', name: 'Droplet Charm', masteryLevel: 5 },
  { id: 'starfish', name: 'Starfish', masteryLevel: 8 },
] as const;
