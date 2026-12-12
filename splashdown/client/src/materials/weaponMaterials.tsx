import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';
import './waterFillMaterial';

/** Glossy white/blue plastic body — the main shell material for every weapon. */
export function glossyBodyProps(color: string, opts: { roughness?: number; metalness?: number } = {}) {
  return {
    color,
    roughness: opts.roughness ?? 0.22,
    metalness: opts.metalness ?? 0.15,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.4,
  };
}

/** Darker trim plastic (grips, triggers, mechanical accents). */
export function trimProps(color: string) {
  return { color, roughness: 0.4, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 };
}

/** Glowing cyan energy accent — nozzle rings, power cores, seams. */
export function energyGlowProps(color: string, intensity = 1.6) {
  return {
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.3,
    metalness: 0.1,
    toneMapped: false,
  };
}

/** Brushed metal for barrels, scopes, mechanical details. */
export function metalProps(color = '#c9d6e0') {
  return { color, roughness: 0.35, metalness: 0.85 };
}

/** Matte rubber-like grip material — soft, non-reflective, for grip wraps and texture ridges. */
export function rubberProps(color = '#1c2733') {
  return { color, roughness: 0.92, metalness: 0 };
}

interface ReservoirGlassProps {
  color: string;
  thickness?: number;
}

/** Translucent glass shell for water reservoirs/tanks. Place around a WaterVolume. */
export function ReservoirGlassMaterial({ color, thickness = 0.4 }: ReservoirGlassProps) {
  return (
    <MeshTransmissionMaterial
      color={color}
      thickness={thickness}
      roughness={0.08}
      transmission={1}
      ior={1.33}
      chromaticAberration={0.02}
      anisotropy={0.1}
      distortion={0.15}
      distortionScale={0.3}
      temporalDistortion={0.1}
      clearcoat={1}
      attenuationDistance={1.2}
      attenuationColor={color}
    />
  );
}

interface WaterVolumeProps {
  color: string;
  glowColor: string;
  fillLevel: number; // 0..1, animated externally (e.g. from ammo fraction)
  flowSpeed?: number;
  children: React.ReactNode;
}

/** Animated living-water mesh. Wrap a geometry (the reservoir's inner shape) as children. */
export function WaterVolume({ color, glowColor, fillLevel, flowSpeed = 1, children }: WaterVolumeProps) {
  const matRef = useRef<any>(null);
  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uTime += delta;
      matRef.current.uFillLevel = THREE.MathUtils.lerp(matRef.current.uFillLevel ?? fillLevel, fillLevel, 0.1);
    }
  });
  return (
    <mesh>
      {children}
      <waterFillMaterial
        ref={matRef}
        uColor={new THREE.Color(color)}
        uGlowColor={new THREE.Color(glowColor)}
        uFillLevel={fillLevel}
        uFlowSpeed={flowSpeed}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
