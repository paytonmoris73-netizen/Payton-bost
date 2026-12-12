import { useEffect, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { WEAPON_DATA, moveSpeedMultiplier } from '@splashdown/shared';
import { inputState, installInputListeners, consumeMouseDelta } from './inputState';
import { usePlayerStore } from '../state/playerStore';
import { gameConnection } from '../net/connection';
import { useUiStore } from '../state/uiStore';

const ARENA_HALF = 27.3;
const WALK_SPEED = 4.3;
const SPRINT_MUL = 1.55;
const GRAVITY = 22;
const JUMP_SPEED = 6.4;
const EYE_HEIGHT = 1.62;
const SEND_INTERVAL_MS = 55;

/**
 * Pointer-lock FPS controller. Owns player position (yaw) + camera (pitch).
 * `weaponSlot` is rendered as a child of the camera so the viewmodel inherits
 * both yaw and pitch, exactly like a real first-person weapon.
 */
export function FirstPersonRig({ weaponSlot }: { weaponSlot?: ReactNode }) {
  const rigRef = useRef<THREE.Group>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const velocity = useRef(new THREE.Vector3());
  const pitch = useRef(0);
  const grounded = useRef(true);
  const lastSentAt = useRef(0);
  const { gl } = useThree();

  const setMoving = usePlayerStore((s) => s.setMoving);
  const setSprinting = usePlayerStore((s) => s.setSprinting);
  const setGrounded = usePlayerStore((s) => s.setGrounded);
  const equippedWeapon = usePlayerStore((s) => s.equippedWeapon);

  useEffect(() => {
    const cleanup = installInputListeners();
    const canvas = gl.domElement;
    const onClick = () => {
      if (useUiStore.getState().screen === 'hud') canvas.requestPointerLock();
    };
    canvas.addEventListener('click', onClick);
    if (import.meta.env.DEV) {
      // QA-only: teleport the rig directly. Automated/headless browsers can't
      // grant real Pointer Lock, and the per-frame delta clamp makes simulated
      // WASD movement crawl under this sandbox's low software-rendered FPS —
      // this lets automated visual QA reach distant parts of a map directly.
      (window as any).__SD_DEBUG_TELEPORT__ = (x: number, z: number, y = 0) => {
        if (rigRef.current) {
          rigRef.current.position.set(x, y, z);
          velocity.current.set(0, 0, 0);
        }
      };
    }
    return () => {
      cleanup();
      canvas.removeEventListener('click', onClick);
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 30);
    const rig = rigRef.current;
    const camera = cameraRef.current;
    if (!rig || !camera) return;

    const { dx, dy } = consumeMouseDelta();
    if (inputState.pointerLocked) {
      rig.rotation.y -= dx * 0.0022;
      pitch.current = THREE.MathUtils.clamp(pitch.current + dy * 0.0022, -1.3, 1.3);
      camera.rotation.x = pitch.current;
    }

    const dir = new THREE.Vector3();
    if (inputState.forward) dir.z -= 1;
    if (inputState.back) dir.z += 1;
    if (inputState.left) dir.x -= 1;
    if (inputState.right) dir.x += 1;
    const moving = dir.lengthSq() > 0 && inputState.pointerLocked;
    if (moving) dir.normalize();
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), rig.rotation.y);

    const mobilityMul = moveSpeedMultiplier(WEAPON_DATA[equippedWeapon].stats);
    const sprinting = inputState.sprint && moving && !inputState.back;
    const speed = WALK_SPEED * (sprinting ? SPRINT_MUL : 1) * mobilityMul;
    const targetVelX = dir.x * speed;
    const targetVelZ = dir.z * speed;
    const smoothing = 1 - Math.pow(0.0001, delta);
    velocity.current.x = THREE.MathUtils.lerp(velocity.current.x, targetVelX, smoothing);
    velocity.current.z = THREE.MathUtils.lerp(velocity.current.z, targetVelZ, smoothing);

    if (grounded.current && inputState.jumpPressed) {
      velocity.current.y = JUMP_SPEED;
      grounded.current = false;
    }
    velocity.current.y -= GRAVITY * delta;

    rig.position.addScaledVector(velocity.current, delta);
    if (rig.position.y <= 0) {
      rig.position.y = 0;
      velocity.current.y = 0;
      grounded.current = true;
    }
    rig.position.x = THREE.MathUtils.clamp(rig.position.x, -ARENA_HALF, ARENA_HALF);
    rig.position.z = THREE.MathUtils.clamp(rig.position.z, -ARENA_HALF, ARENA_HALF);

    setMoving(moving);
    setSprinting(sprinting);
    setGrounded(grounded.current);

    const now = performance.now();
    if (now - lastSentAt.current > SEND_INTERVAL_MS) {
      lastSentAt.current = now;
      gameConnection.send({
        type: 'move',
        position: { x: rig.position.x, y: rig.position.y, z: rig.position.z },
        yaw: rig.rotation.y,
        pitch: pitch.current,
        moving,
        sprinting,
      });
    }
  });

  return (
    <group ref={rigRef} position={[0, 0, 0]}>
      <PerspectiveCamera ref={cameraRef} makeDefault fov={72} near={0.02} far={200} position={[0, EYE_HEIGHT, 0]}>
        {/* Fixed relative to the camera so the viewmodel is always readable, regardless of which way the player is facing relative to the world's directional light. */}
        <pointLight position={[0.3, 0.1, 0.3]} intensity={2.2} distance={2.5} decay={2} color="#eaf6ff" />
        {weaponSlot}
      </PerspectiveCamera>
    </group>
  );
}
