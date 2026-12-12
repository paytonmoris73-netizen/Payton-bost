export const WEAPON_IDS = [
  'water_blaster',
  'splash_pistol',
  'aqua_shotgun',
  'bubble_gun',
  'hydro_cannon',
  'rainbow_blaster',
  'water_sniper',
  'dual_splashers',
  'tsunami_rifle',
  'aqua_prime',
] as const;

export type WeaponId = (typeof WEAPON_IDS)[number];
