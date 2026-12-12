import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeaponModelProps } from './types';
import { Body, Grip, Trigger, TriggerGuard, Reservoir, MuzzleAnchor, MetalPart, ReservoirCollar, WaterLevelTicks, GripRidges } from './parts';
import { energyGlowProps } from '../../materials/weaponMaterials';

const HUES = [0.95, 0.75, 0.55, 0.35, 0.15];

/** Faceted prism body, layered cycling-color rings along the barrel. */
export function RainbowBlasterModel({ ammoFraction, colors, muzzleRef }: WeaponModelProps) {
  const ringRefs = useRef<THREE.Mesh[]>([]);
  useFrame(({ clock }) => {
    ringRefs.current.forEach((mesh, i) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const hue = (HUES[i % HUES.length] + clock.elapsedTime * 0.08) % 1;
      mat.color.setHSL(hue, 0.85, 0.6);
      mat.emissive.setHSL(hue, 0.9, 0.55);
      mat.emissiveIntensity = 1.6 + Math.sin(clock.elapsedTime * 3 + i) * 0.3;
    });
  });
  return (
    <group>
      <mesh position={[0, 0.03, -0.08]} rotation={[0, Math.PI / 4, 0]}>
        <octahedronGeometry args={[0.07, 0]} />
        <meshPhysicalMaterial color={colors.primaryColor} roughness={0.15} metalness={0.1} clearcoat={1} />
      </mesh>
      <Reservoir
        position={[0, 0.06, -0.02]}
        radius={0.04}
        length={0.02}
        shape="sphere"
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
        flowSpeed={1.2}
      />
      <ReservoirCollar position={[0, 0.02, -0.02]} rotation={[Math.PI / 2, 0, 0]} radius={0.04} />
      <WaterLevelTicks position={[0.042, 0.06, -0.02]} axis={[0, 1, 0]} count={3} spacing={0.012} tickLength={0.01} />
      <MetalPart position={[0, 0.03, -0.2]} rotation={[Math.PI / 2, 0, 0]} args={[0.024, 0.024, 0.16]} />
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) ringRefs.current[i] = el;
          }}
          position={[0, 0.03, -0.14 - i * 0.055]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.03 - i * 0.002, 0.007, 10, 24]} />
          <meshStandardMaterial {...energyGlowProps(colors.accentColor)} />
        </mesh>
      ))}
      <Grip position={[0, -0.12, 0.05]} rotation={[0.38, 0, 0]} radius={0.026} length={0.13} color={colors.secondaryColor} />
      <GripRidges
        position={[0, -0.12, 0.05]}
        rotation={[0.38 + Math.PI / 2, 0, 0]}
        direction={[0, Math.cos(0.38), Math.sin(0.38)]}
        radius={0.03}
        count={3}
        spacing={0.022}
        color={colors.primaryColor}
      />
      <TriggerGuard position={[0, -0.06, 0.06]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.045, 0.07]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.03, -0.32]} muzzleRef={muzzleRef} />
    </group>
  );
}
