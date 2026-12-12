import { useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { nanoid } from 'nanoid';
import { WEAPON_DATA, fireIntervalMs, type WeaponId } from '@splashdown/shared';
import type { Group } from 'three';
import { useVfx } from '../vfx/VfxManager';
import { useWeaponRuntimeStore } from '../state/weaponRuntimeStore';
import { inputState } from '../engine/inputState';
import { gameConnection } from '../net/connection';
import { WaterShot } from '../game/ballistics';
import { playWeaponFire, playWeaponReload, playWeaponEmpty, playWeaponImpact } from '../audio/weaponSounds';
import type { WeaponAnimatorHandle } from '../animation/useWeaponAnimator';

const AUTO_FIRE_MODES = new Set(['stream', 'prismatic', 'overdrive']);
const CHARGE_MODES = new Set(['charge', 'overdrive']);

export function useWeaponController(
  weaponId: WeaponId,
  active: boolean,
  muzzleRef: RefObject<Group>,
  secondaryMuzzleRef: RefObject<Group>,
  anim: WeaponAnimatorHandle,
) {
  const vfx = useVfx();
  const { camera } = useThree();
  const activeShots = useRef<WaterShot[]>([]);
  const prevFirePressed = useRef(false);
  const dualToggle = useRef(0);
  const inspectArmed = useRef(true);

  useFrame((_, rawDelta) => {
    if (!active) return;
    const delta = Math.min(rawDelta, 1 / 30);
    const def = WEAPON_DATA[weaponId];
    const runtime = useWeaponRuntimeStore.getState();
    const rt = runtime.ensure(weaponId);

    // ---- advance in-flight shots (visual ballistics: ground/wall only) ----
    for (let i = activeShots.current.length - 1; i >= 0; i--) {
      const shot = activeShots.current[i];
      vfx.spawnTrailDroplet(
        shot.position,
        shot.velocity,
        new THREE.Color(def.visuals.accentColor),
        0.4 * def.splashScale,
      );
      const resolution = shot.step(delta, []);
      if (resolution) {
        vfx.spawnImpactBurst(resolution.hitPoint, resolution.hitNormal, new THREE.Color(def.visuals.emissiveColor), def.splashScale);
        playWeaponImpact(weaponId, resolution.distanceTraveled);
        activeShots.current.splice(i, 1);
      } else if (!shot.alive) {
        activeShots.current.splice(i, 1);
      }
    }

    // ---- charge build-up for charge/overdrive weapons ----
    if (CHARGE_MODES.has(def.fireMode) && inputState.firePressed && !rt.reloading && rt.ammo > 0) {
      const maxMs = def.chargeMaxMs ?? 800;
      runtime.setCharge(weaponId, Math.min(1, rt.charge + delta * 1000 / maxMs));
    } else if (!inputState.firePressed && rt.charge > 0 && CHARGE_MODES.has(def.fireMode)) {
      // Released: fire with whatever charge was built up.
      fire(rt.charge || 0.35);
      runtime.setCharge(weaponId, 0);
    }

    // ---- reload auto-trigger on empty ----
    if (rt.ammo <= 0 && !rt.reloading && inputState.firePressed) {
      playWeaponEmpty(weaponId);
    }

    // ---- fire input handling ----
    const isAuto = AUTO_FIRE_MODES.has(def.fireMode);
    const pressedEdge = inputState.firePressed && !prevFirePressed.current;
    if (!CHARGE_MODES.has(def.fireMode)) {
      if ((isAuto && inputState.firePressed) || pressedEdge) {
        fire(1);
      }
    }
    prevFirePressed.current = inputState.firePressed;

    // ---- reload input ----
    if (inputState.reloadPressed) {
      inputState.reloadPressed = false;
      requestReload();
    }

    // ---- inspect input ----
    if (inputState.inspectPressed) {
      if (inspectArmed.current) {
        anim.triggerInspect();
        inspectArmed.current = false;
      }
    } else {
      inspectArmed.current = true;
    }
  });

  function fire(chargeAmount: number) {
    const def = WEAPON_DATA[weaponId];
    const runtime = useWeaponRuntimeStore.getState();
    const rt = runtime.ensure(weaponId);
    if (rt.reloading) return;
    if (rt.ammo <= 0) {
      playWeaponEmpty(weaponId);
      return;
    }
    const now = performance.now();
    const interval = fireIntervalMs(def.stats);
    if (!CHARGE_MODES.has(def.fireMode) && now - rt.lastFireAt < interval) return;
    runtime.setLastFireAt(weaponId, now);

    const useSecondary = def.dualWield && dualToggle.current % 2 === 1;
    dualToggle.current++;
    const anchor = useSecondary ? secondaryMuzzleRef.current : muzzleRef.current;
    if (!anchor) return;

    const origin = new THREE.Vector3();
    anchor.getWorldPosition(origin);
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);

    runtime.decrementAmmo(weaponId, 1);
    anim.triggerFire(def.fireMode === 'spread' ? 1.3 : def.fireMode === 'charge' ? 1.1 + chargeAmount : 0.85);
    playWeaponFire(weaponId);

    const pelletCount = def.fireMode === 'spread' ? def.pelletsPerShot ?? 6 : 1;
    const spreadAngle = def.fireMode === 'spread' ? 0.16 : 0.01;
    const gravity = def.fireMode === 'arc' ? 5.5 : 0.25;
    const speed = def.projectileSpeed * (def.fireMode === 'charge' || def.fireMode === 'overdrive' ? 0.7 + chargeAmount * 0.6 : 1);

    for (let p = 0; p < pelletCount; p++) {
      const dir = direction.clone();
      if (pelletCount > 1 || def.fireMode === 'semi') {
        dir.x += (Math.random() - 0.5) * spreadAngle;
        dir.y += (Math.random() - 0.5) * spreadAngle;
        dir.normalize();
      }
      const shot = new WaterShot(origin, dir, speed, gravity, def.projectileSpeed * 2.4);
      activeShots.current.push(shot);
    }

    gameConnection.send({
      type: 'fire',
      weaponId,
      clientShotId: nanoid(8),
      origin: { x: origin.x, y: origin.y, z: origin.z },
      direction: { x: direction.x, y: direction.y, z: direction.z },
      charge: CHARGE_MODES.has(def.fireMode) ? chargeAmount : undefined,
    });
  }

  function requestReload() {
    const def = WEAPON_DATA[weaponId];
    const rt = useWeaponRuntimeStore.getState().ensure(weaponId);
    if (rt.reloading || rt.ammo >= def.stats.ammoCapacity) return;
    playWeaponReload(weaponId);
    useWeaponRuntimeStore.getState().startReload(weaponId, def.reloadTimeMs);
    gameConnection.send({ type: 'reload', weaponId });
  }
}
