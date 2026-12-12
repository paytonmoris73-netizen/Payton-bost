import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeaponModelProps } from './types';
import {
  Body,
  TrimPart,
  Grip,
  Trigger,
  TriggerGuard,
  Reservoir,
  GlowRing,
  MuzzleAnchor,
  MetalPart,
  BarrelRings,
  ReservoirCollar,
  WaterLevelTicks,
  GripRidges,
  ScrewDetail,
  PanelSeam,
} from './parts';
import { energyGlowProps } from '../../materials/weaponMaterials';

/** The signature legendary. Crowned reservoir crest, dual-stage tanks, swept fins. */
export function AquaPrimeModel({ ammoFraction, charge, colors, muzzleRef }: WeaponModelProps) {
  const crownRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (crownRef.current) crownRef.current.rotation.y = clock.elapsedTime * 0.4;
  });
  return (
    <group>
      <Body position={[0, 0.02, -0.1]} args={[0.052, 0.22, 0]} color={colors.primaryColor} shape="capsule" rotation={[Math.PI / 2, 0, 0]} />
      <PanelSeam position={[0, 0.038, -0.1]} length={0.2} />
      <ScrewDetail position={[0.037, 0.02, -0.01]} radius={0.007} />
      <ScrewDetail position={[0.037, 0.02, -0.19]} radius={0.007} />
      <TrimPart position={[0, 0.02, 0.05]} args={[0.06, 0.07, 0.1]} color={colors.secondaryColor} shape="box" />

      {/* Dual-stage reservoirs: large primary + smaller secondary stage */}
      <Reservoir
        position={[0, 0.07, -0.08]}
        radius={0.052}
        length={0.0}
        shape="sphere"
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
        flowSpeed={0.9}
      />
      <ReservoirCollar position={[0, 0.07, -0.08]} radius={0.052} />
      <WaterLevelTicks position={[0.057, 0.07, -0.08]} axis={[0, 0, 1]} count={4} spacing={0.017} />
      <Reservoir
        position={[0, 0.03, 0.03]}
        radius={0.03}
        length={0.0}
        shape="sphere"
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={Math.min(1, ammoFraction + 0.15)}
        flowSpeed={1.1}
      />
      <ReservoirCollar position={[0, 0.03, 0.03]} radius={0.03} />

      {/* Crown crest on top of the main reservoir */}
      <group ref={crownRef} position={[0, 0.12, -0.08]}>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.035, 0.015, Math.sin(a) * 0.035]} rotation={[0, -a, 0]}>
              <coneGeometry args={[0.009, 0.03, 6]} />
              <meshStandardMaterial {...energyGlowProps(colors.accentColor, 1.3)} />
            </mesh>
          );
        })}
      </group>

      <MetalPart position={[0, 0.045, -0.3]} rotation={[Math.PI / 2, 0, 0]} args={[0.03, 0.03, 0.18]} />
      <BarrelRings position={[0, 0.045, -0.3]} radius={0.0325} count={2} spacing={0.05} />
      <GlowRing position={[0, 0.045, -0.4]} radius={0.034} tube={0.009} color={colors.accentColor} pulse={charge} />
      <GlowRing position={[0, 0.045, -0.37]} radius={0.028} tube={0.005} color={colors.emissiveColor} pulse={charge * 0.6} />

      {/* Swept side fins */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.045, 0.03, -0.02]} rotation={[0, 0, side * 0.5]}>
          <boxGeometry args={[0.004, 0.09, 0.05]} />
          <meshPhysicalMaterial color={colors.secondaryColor} roughness={0.15} metalness={0.4} clearcoat={1} />
        </mesh>
      ))}

      <Grip position={[0, -0.14, 0.08]} rotation={[0.3, 0, 0]} radius={0.03} length={0.15} color={colors.secondaryColor} />
      <GripRidges position={[0, -0.14, 0.08]} rotation={[0.3 + Math.PI / 2, 0, 0]} direction={[0, Math.cos(0.3), Math.sin(0.3)]} radius={0.032} color={colors.primaryColor} />
      <TriggerGuard position={[0, -0.07, 0.08]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.055, 0.09]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.045, -0.42]} muzzleRef={muzzleRef} />
    </group>
  );
}
