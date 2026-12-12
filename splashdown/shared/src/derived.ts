import type { WeaponStatBlock } from './weaponTypes.js';

function lerp(min: number, max: number, t01: number): number {
  const t = Math.max(0, Math.min(100, t01)) / 100;
  return min + (max - min) * t;
}

/** Shots fired per second at fireRate=100 vs fireRate=0, before fire-mode specific multipliers. */
export function shotsPerSecond(stats: WeaponStatBlock): number {
  return lerp(1.1, 11, stats.fireRate);
}

export function fireIntervalMs(stats: WeaponStatBlock): number {
  return 1000 / shotsPerSecond(stats);
}

/** Effective hit range in meters before damage falloff begins. */
export function effectiveRangeMeters(stats: WeaponStatBlock): number {
  return lerp(10, 55, stats.range);
}

/** Range in meters beyond which the weapon can no longer hit anything. */
export function maxRangeMeters(stats: WeaponStatBlock): number {
  return effectiveRangeMeters(stats) * 1.4;
}

/** Multiplier applied to the player's base move speed while this weapon is equipped/aiming. */
export function moveSpeedMultiplier(stats: WeaponStatBlock): number {
  return lerp(0.78, 1.32, stats.mobility);
}

/** Linear damage falloff from 100% at point-blank to floor% at maxRange. */
export function damageAtDistance(stats: WeaponStatBlock, distanceMeters: number): number {
  const eff = effectiveRangeMeters(stats);
  const max = maxRangeMeters(stats);
  if (distanceMeters <= eff) return stats.damage;
  if (distanceMeters >= max) return stats.damage * 0.35;
  const t = (distanceMeters - eff) / (max - eff);
  return stats.damage * (1 - t * 0.65);
}
