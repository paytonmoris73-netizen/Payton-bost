import { WEAPON_DATA, type WeaponId } from '@splashdown/shared';
import { audioEngine } from './synth';

export function playWeaponFire(weaponId: WeaponId, pelletIndex = 0) {
  const def = WEAPON_DATA[weaponId];
  audioEngine.play(def.audio.fire, { pitchJitter: 0.05, volume: pelletIndex === 0 ? 1 : 0.6 });
}

export function playWeaponReload(weaponId: WeaponId) {
  audioEngine.play(WEAPON_DATA[weaponId].audio.reload, { pitchJitter: 0.02 });
}

export function playWeaponEmpty(weaponId: WeaponId) {
  audioEngine.play(WEAPON_DATA[weaponId].audio.empty, { pitchJitter: 0.08 });
}

export function playWeaponImpact(weaponId: WeaponId, distance = 0) {
  const falloff = Math.max(0.35, 1 - distance / 80);
  audioEngine.play(WEAPON_DATA[weaponId].audio.impact, { pitchJitter: 0.1, volume: falloff });
}
