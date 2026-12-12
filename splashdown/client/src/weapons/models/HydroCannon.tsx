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

/** Oversized barrel shroud, glowing charge core, heavy stock. Hold it, feel it build. */
export function HydroCannonModel({ ammoFraction, charge, colors, muzzleRef }: WeaponModelProps) {
  const coreRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const mat = coreRef.current?.material as THREE.MeshStandardMaterial | undefined;
    if (mat) mat.emissiveIntensity = 1.2 + charge * 3.5 + Math.sin(clock.elapsedTime * 6) * 0.2;
    if (coreRef.current) coreRef.current.scale.setScalar(1 + charge * 0.25);
  });
  return (
    <group>
      <Body position={[0, 0.02, -0.1]} args={[0.065, 0.2, 0.2]} color={colors.primaryColor} shape="box" />
      <TrimPart position={[0, 0.02, 0.05]} args={[0.07, 0.09, 0.14]} color={colors.secondaryColor} shape="box" />
      <ScrewDetail position={[0.025, 0.04, 0.12]} rotation={[Math.PI / 2, 0, 0]} />
      <ScrewDetail position={[-0.025, 0.04, 0.12]} rotation={[Math.PI / 2, 0, 0]} />
      <PanelSeam position={[0, 0.065, 0.05]} length={0.06} />
      <MetalPart position={[0, 0.045, -0.26]} rotation={[Math.PI / 2, 0, 0]} args={[0.06, 0.06, 0.2]} />
      <BarrelRings position={[0, 0.045, -0.28]} radius={0.064} count={2} spacing={0.06} color={colors.secondaryColor} />
      <mesh ref={coreRef} position={[0, 0.045, -0.2]}>
        <sphereGeometry args={[0.035, 20, 16]} />
        <meshStandardMaterial {...energyGlowProps(colors.emissiveColor, 1.2)} />
      </mesh>
      <GlowRing position={[0, 0.045, -0.35]} radius={0.058} tube={0.01} color={colors.accentColor} pulse={charge} />
      <Reservoir
        position={[0, -0.03, -0.1]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.05}
        length={0.12}
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
        flowSpeed={1.4}
      />
      <ReservoirCollar position={[0, -0.03, -0.04]} radius={0.05} />
      <ReservoirCollar position={[0, -0.03, -0.16]} radius={0.05} />
      <WaterLevelTicks position={[0.056, -0.03, -0.1]} axis={[0, 0, 1]} count={4} spacing={0.022} />
      <Grip position={[0, -0.16, 0.08]} rotation={[0.3, 0, 0]} radius={0.032} length={0.16} color={colors.secondaryColor} />
      <GripRidges
        position={[0, -0.16, 0.08]}
        rotation={[0.3 + Math.PI / 2, 0, 0]}
        direction={[0, Math.cos(0.3), Math.sin(0.3)]}
        radius={0.036}
        count={4}
        spacing={0.026}
        color={colors.primaryColor}
      />
      <TriggerGuard position={[0, -0.08, 0.08]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.06, 0.09]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.045, -0.37]} muzzleRef={muzzleRef} />
    </group>
  );
}
