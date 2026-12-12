import type { WeaponId } from './weaponIds.js';
import type { Rarity } from './rarity.js';

/** How a weapon releases water. Drives both behavior and VFX/animation selection. */
export type FireMode =
  | 'stream' // continuous automatic stream (Water Blaster, Tsunami Rifle)
  | 'semi' // one squeeze, one burst (Splash Pistol, Dual Splashers)
  | 'spread' // multiple pellets in a cone (Aqua Shotgun)
  | 'arc' // lobbed projectile with gravity (Bubble Gun)
  | 'charge' // hold to charge, release to fire (Hydro Cannon)
  | 'precision' // slow, high-damage single stream with scope (Water Sniper)
  | 'prismatic' // cycling multi-color stream (Rainbow Blaster)
  | 'overdrive'; // signature dual-stage fire mode (Aqua Prime)

/** Raw 0-100 balance stats as given in the design brief, plus real ammo count. */
export interface WeaponStatBlock {
  damage: number;
  fireRate: number;
  range: number;
  mobility: number;
  ammoCapacity: number;
}

export interface WeaponVisuals {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  reservoirColor: string;
  emissiveColor: string;
  /** Short silhouette description used for UI iconography and art QA, not rendering. */
  silhouette: string;
}

export interface ToneSpec {
  frequency: number;
  type: 'sine' | 'square' | 'sawtooth' | 'triangle';
  duration: number;
  noiseMix: number; // 0-1, amount of filtered white noise blended in
  sweepTo?: number; // optional frequency sweep target
}

export interface WeaponAudioProfile {
  fire: ToneSpec;
  reload: ToneSpec;
  empty: ToneSpec;
  impact: ToneSpec;
}

export interface UnlockRequirement {
  type: 'default' | 'level' | 'mastery' | 'achievement';
  level?: number;
  requiredWeaponMastery?: { weaponId: WeaponId; level: number };
  achievementLabel?: string;
  label: string;
}

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  tagline: string;
  description: string;
  rarity: Rarity;
  fireMode: FireMode;
  stats: WeaponStatBlock;
  visuals: WeaponVisuals;
  audio: WeaponAudioProfile;
  unlock: UnlockRequirement;
  /** Projectile travel speed in meters/second, used by ballistics + VFX trail timing. */
  projectileSpeed: number;
  /** Multiplier applied to base splash/droplet VFX size. */
  splashScale: number;
  /** Full reload duration in ms. */
  reloadTimeMs: number;
  /** For 'spread': number of pellets per shot. */
  pelletsPerShot?: number;
  /** For 'charge'/'overdrive': ms to reach full charge. */
  chargeMaxMs?: number;
  /** For 'semi' weapons fired in pairs (Dual Splashers). */
  dualWield?: boolean;
}
