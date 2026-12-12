import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InstancedParticlePool } from './InstancedParticlePool';
import { useSettingsStore } from '../state/settingsStore';
import { usePerfStore } from '../state/perfStore';

const PARTICLE_DENSITY_BY_QUALITY: Record<'low' | 'medium' | 'high', number> = { low: 0.4, medium: 0.7, high: 1 };

/** Live multiplier on how many particles a burst spawns — cheaper than resizing pools, and reacts instantly to both the player's quality setting and dynamic resolution scaling. */
function currentParticleDensity(): number {
  const quality = useSettingsStore.getState().applied.graphics.particleQuality;
  const dynamicScale = usePerfStore.getState().dynamicScaleMultiplier;
  return PARTICLE_DENSITY_BY_QUALITY[quality] * dynamicScale;
}

export interface VfxApi {
  spawnTrailDroplet: (position: THREE.Vector3, velocity: THREE.Vector3, color: THREE.Color, scale: number) => void;
  spawnBubble: (position: THREE.Vector3, velocity: THREE.Vector3, color: THREE.Color, scale: number) => void;
  spawnImpactBurst: (
    position: THREE.Vector3,
    normal: THREE.Vector3,
    color: THREE.Color,
    scale: number,
  ) => void;
}

const VfxContext = createContext<VfxApi | null>(null);

export function useVfx(): VfxApi {
  const ctx = useContext(VfxContext);
  if (!ctx) throw new Error('useVfx() must be used within <VfxManager>');
  return ctx;
}

const UP = new THREE.Vector3(0, 1, 0);
const tmpQuat = new THREE.Quaternion();

/**
 * Owns every pooled particle system in the game (water trails, impact
 * droplets, splash rings, bubbles) and drives their simulation from a single
 * useFrame tick. Mount once near the scene root; everything else talks to it
 * through useVfx().
 */
export function VfxManager({ children }: { children: ReactNode }) {
  const dropletPool = useMemo(
    () => new InstancedParticlePool(new THREE.SphereGeometry(0.035, 10, 8), 400),
    [],
  );
  const splashDropletPool = useMemo(
    () => new InstancedParticlePool(new THREE.SphereGeometry(0.05, 10, 8), 300),
    [],
  );
  const ringPool = useMemo(
    () => new InstancedParticlePool(new THREE.RingGeometry(0.08, 0.5, 20), 60, { depthWrite: false }),
    [],
  );
  const bubblePool = useMemo(
    () => new InstancedParticlePool(new THREE.SphereGeometry(0.08, 10, 10), 80),
    [],
  );

  const api = useRef<VfxApi>({
    spawnTrailDroplet(position, velocity, color, scale) {
      dropletPool.spawn({
        position,
        velocity: velocity.clone().multiplyScalar(0.15).add(randomJitter(0.4)),
        gravity: 3.5,
        drag: 1.2,
        lifetime: 0.25 + Math.random() * 0.15,
        scaleFrom: scale * (0.7 + Math.random() * 0.5),
        scaleTo: scale * 0.1,
        color,
        alphaFrom: 0.9,
        alphaTo: 0,
      });
    },
    spawnBubble(position, velocity, color, scale) {
      if (currentParticleDensity() < 0.5 && Math.random() > currentParticleDensity()) return;
      bubblePool.spawn({
        position,
        velocity,
        gravity: -0.6, // bubbles drift upward ever so slightly
        drag: 0.25,
        lifetime: 1.4 + Math.random() * 0.6,
        scaleFrom: scale * 0.4,
        scaleTo: scale,
        color,
        alphaFrom: 0.5,
        alphaTo: 0.15,
      });
    },
    spawnImpactBurst(position, normal, color, scale) {
      tmpQuat.setFromUnitVectors(UP, normal.clone().normalize());
      ringPool.spawn({
        position: position.clone().addScaledVector(normal, 0.02),
        velocity: new THREE.Vector3(),
        gravity: 0,
        drag: 0,
        lifetime: 0.4,
        scaleFrom: 0.2 * scale,
        scaleTo: 2.2 * scale,
        color,
        alphaFrom: 0.8,
        alphaTo: 0,
        quaternion: tmpQuat.clone(),
      });

      const count = Math.max(2, Math.round((Math.round(8 * scale) + 4) * currentParticleDensity()));
      for (let i = 0; i < count; i++) {
        const dir = randomHemisphere(normal);
        splashDropletPool.spawn({
          position: position.clone().addScaledVector(normal, 0.03),
          velocity: dir.multiplyScalar(1.5 + Math.random() * 2.5 * scale),
          gravity: 9,
          drag: 0.6,
          lifetime: 0.4 + Math.random() * 0.4,
          scaleFrom: scale * (0.5 + Math.random() * 0.5),
          scaleTo: scale * 0.05,
          color,
          alphaFrom: 0.95,
          alphaTo: 0,
        });
      }
    },
  });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    dropletPool.update(dt);
    splashDropletPool.update(dt);
    ringPool.update(dt);
    bubblePool.update(dt);
  });

  return (
    <VfxContext.Provider value={api.current}>
      <primitive object={dropletPool.mesh} />
      <primitive object={splashDropletPool.mesh} />
      <primitive object={ringPool.mesh} />
      <primitive object={bubblePool.mesh} />
      {children}
    </VfxContext.Provider>
  );
}

function randomJitter(magnitude: number): THREE.Vector3 {
  return new THREE.Vector3(
    (Math.random() - 0.5) * magnitude,
    (Math.random() - 0.5) * magnitude,
    (Math.random() - 0.5) * magnitude,
  );
}

function randomHemisphere(normal: THREE.Vector3): THREE.Vector3 {
  const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize();
  if (v.dot(normal) < 0) v.reflect(normal);
  return v;
}
