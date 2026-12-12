import { useEffect, useRef } from 'react';
import type { Group } from 'three';
import { WEAPON_DATA, defaultLoadout } from '@splashdown/shared';
import { usePlayerStore } from '../state/playerStore';
import { useInventoryStore } from '../state/inventoryStore';
import { useWeaponRuntimeStore } from '../state/weaponRuntimeStore';
import { useWeaponAnimator } from '../animation/useWeaponAnimator';
import { useWeaponController } from './useWeaponController';
import { WEAPON_MODEL_REGISTRY } from './models/registry';
import { resolveWeaponColors } from './skinResolution';

/** The equipped weapon's full viewmodel: model + animation rig + behavior controller, mounted as a child of the camera. */
export function WeaponRig() {
  const equippedWeapon = usePlayerStore((s) => s.equippedWeapon);
  const storedLoadout = useInventoryStore((s) => s.profile.loadouts[equippedWeapon]);
  const loadout = storedLoadout ?? defaultLoadout();
  const runtime = useWeaponRuntimeStore((s) => s.runtimes[equippedWeapon]);

  const muzzleRef = useRef<Group>(null);
  const secondaryMuzzleRef = useRef<Group>(null);
  const [groupRef, animHandle] = useWeaponAnimator(true);

  useWeaponController(equippedWeapon, true, muzzleRef, secondaryMuzzleRef, animHandle);

  useEffect(() => {
    animHandle.triggerSwitchIn();
  }, [equippedWeapon, animHandle]);

  const Model = WEAPON_MODEL_REGISTRY[equippedWeapon];
  const def = WEAPON_DATA[equippedWeapon];
  const colors = resolveWeaponColors(equippedWeapon, loadout);
  const ammoFraction = runtime ? runtime.ammo / def.stats.ammoCapacity : 1;
  const charge = runtime?.charge ?? 0;

  return (
    <group ref={groupRef}>
      <Model ammoFraction={ammoFraction} charge={charge} colors={colors} muzzleRef={muzzleRef} secondaryMuzzleRef={secondaryMuzzleRef} />
    </group>
  );
}
