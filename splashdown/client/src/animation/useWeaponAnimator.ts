import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import * as THREE from 'three';
import { inputState } from '../engine/inputState';
import { usePlayerStore } from '../state/playerStore';

export interface WeaponAnimatorHandle {
  triggerFire: (kickScale?: number) => void;
  triggerReload: (durationMs: number) => void;
  triggerSwitchIn: () => void;
  triggerInspect: () => void;
}

interface AnimState {
  recoil: number; // 0..1, decays
  reloadT: number; // 0..1 progress through reload, or -1 if not reloading
  reloadDuration: number;
  switchInT: number; // 0..1, 1 = fully drawn
  inspectT: number; // 0..1 progress, -1 if not inspecting
  bobPhase: number;
  landBounce: number;
  wasGrounded: boolean;
  swayX: number;
  swayY: number;
}

const BASE_POS = new THREE.Vector3(0.24, -0.2, -0.36);
const DOWN_POS = new THREE.Vector3(0.24, -0.55, -0.3);

/**
 * Procedural first-person animation state machine shared by every weapon.
 * Returns a ref to attach to the weapon's root group plus imperative
 * triggers the weapon controller calls on fire/reload/switch/inspect.
 * Pure lerp/spring based — no keyframe assets, so it works identically for
 * all ten (very differently shaped) weapons.
 */
export function useWeaponAnimator(active: boolean): [React.RefObject<Group>, WeaponAnimatorHandle] {
  const groupRef = useRef<Group>(null);
  const state = useRef<AnimState>({
    recoil: 0,
    reloadT: -1,
    reloadDuration: 1,
    switchInT: active ? 1 : 0,
    inspectT: -1,
    bobPhase: 0,
    landBounce: 0,
    wasGrounded: true,
    swayX: 0,
    swayY: 0,
  });

  const handle = useRef<WeaponAnimatorHandle>({
    triggerFire(kickScale = 1) {
      state.current.recoil = Math.min(1.4, state.current.recoil + kickScale);
    },
    triggerReload(durationMs) {
      state.current.reloadT = 0;
      state.current.reloadDuration = durationMs / 1000;
    },
    triggerSwitchIn() {
      state.current.switchInT = 0;
    },
    triggerInspect() {
      if (state.current.reloadT < 0) state.current.inspectT = 0;
    },
  });

  useFrame((_, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 1 / 30);
    const s = state.current;
    const player = usePlayerStore.getState();

    // Recoil: fast kick back, slow return.
    s.recoil = Math.max(0, s.recoil - delta * 5.2);

    // Reload progress.
    if (s.reloadT >= 0) {
      s.reloadT += delta / s.reloadDuration;
      if (s.reloadT >= 1) s.reloadT = -1;
    }

    // Inspect progress (~1.6s flourish).
    if (s.inspectT >= 0) {
      s.inspectT += delta / 1.6;
      if (s.inspectT >= 1) s.inspectT = -1;
    }

    // Switch-in draw.
    s.switchInT = Math.min(1, s.switchInT + delta / 0.32);

    // Landing bounce.
    if (player.grounded && !s.wasGrounded) s.landBounce = 1;
    s.wasGrounded = player.grounded;
    s.landBounce = Math.max(0, s.landBounce - delta * 4.5);

    // Idle/walk/sprint bob.
    const bobSpeed = player.sprinting ? 11 : player.moving ? 7.5 : 2.2;
    const bobAmount = player.sprinting ? 0.022 : player.moving ? 0.014 : 0.004;
    s.bobPhase += delta * bobSpeed;
    const bobX = Math.cos(s.bobPhase) * bobAmount * 0.6;
    const bobY = Math.abs(Math.sin(s.bobPhase)) * bobAmount;

    // Mouse-look sway (lags behind look direction, settles back). Reads the
    // delta FirstPersonRig already consumed this frame — never consumes it
    // itself, so the two systems don't race over the accumulator.
    const dx = inputState.lastFrameDX;
    const dy = inputState.lastFrameDY;
    s.swayX = THREE.MathUtils.lerp(s.swayX, THREE.MathUtils.clamp(-dx * 0.0009, -0.05, 0.05), 1 - Math.pow(0.0001, delta));
    s.swayY = THREE.MathUtils.lerp(s.swayY, THREE.MathUtils.clamp(-dy * 0.0009, -0.05, 0.05), 1 - Math.pow(0.0001, delta));

    // Compose final transform.
    const drawOffset = (1 - easeOutCubic(s.switchInT)) * -0.5;
    const reloadDip =
      s.reloadT >= 0 ? Math.sin(Math.min(1, s.reloadT) * Math.PI) * 0.14 : 0;
    const reloadSpin = s.reloadT >= 0 ? Math.sin(Math.min(1, s.reloadT) * Math.PI) * 0.5 : 0;

    const inspectActive = s.inspectT >= 0;
    const inspectAngle = inspectActive ? Math.sin(s.inspectT * Math.PI) * 0.9 : 0;
    const inspectRoll = inspectActive ? (1 - Math.cos(s.inspectT * Math.PI * 2)) * 0.3 : 0;

    const targetPos = BASE_POS.clone()
      .lerp(DOWN_POS, Math.abs(drawOffset) + reloadDip * 0.6)
      .add(new THREE.Vector3(bobX + s.swayX, bobY + s.swayY - s.landBounce * 0.05, s.recoil * 0.1));

    group.position.lerp(targetPos, 1 - Math.pow(0.00001, delta));

    group.rotation.x = -s.recoil * 0.22 - reloadDip * 0.3 + s.landBounce * 0.12;
    group.rotation.y = reloadSpin + inspectAngle * 0.4 - s.swayX * 1.4;
    group.rotation.z = -s.swayY * 1.2 + inspectRoll;
  });

  return [groupRef, handle.current];
}

function easeOutCubic(t: number): number {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}
