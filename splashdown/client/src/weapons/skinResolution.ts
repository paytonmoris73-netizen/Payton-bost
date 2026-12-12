import { getSkinsForWeapon, type SkinColorSet, type WeaponId, type WeaponLoadout } from '@splashdown/shared';

export function resolveWeaponColors(weaponId: WeaponId, loadout: WeaponLoadout): SkinColorSet {
  const skins = getSkinsForWeapon(weaponId);
  const skin = skins.find((s) => s.id === loadout.skinId) ?? skins[0];
  return skin.colors;
}
