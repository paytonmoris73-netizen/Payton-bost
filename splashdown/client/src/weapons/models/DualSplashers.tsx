import type { Ref } from 'react';
import type { Group } from 'three';
import type { SkinColorSet } from '@splashdown/shared';
import type { WeaponModelProps } from './types';
import {
  Body,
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
} from './parts';

function SplasherUnit({ colors, ammoFraction, muzzleRef }: { colors: SkinColorSet; ammoFraction: number; muzzleRef?: Ref<Group> }) {
  return (
    <group>
      <Body position={[0, 0.02, -0.03]} args={[0.03, 0.065, 0]} color={colors.primaryColor} shape="capsule" rotation={[Math.PI / 2, 0, 0]} />
      <ScrewDetail position={[0.018, 0.02, -0.01]} radius={0.006} />
      <Reservoir
        position={[0, 0.028, -0.02]}
        radius={0.032}
        length={0.015}
        shape="sphere"
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
        flowSpeed={1.5}
      />
      <ReservoirCollar position={[0, 0.028, -0.02]} radius={0.032} />
      <WaterLevelTicks position={[0, 0.028, -0.053]} axis={[1, 0, 0]} count={3} spacing={0.012} tickLength={0.01} />
      <MetalPart position={[0, 0.028, -0.1]} rotation={[Math.PI / 2, 0, 0]} args={[0.014, 0.014, 0.08]} />
      <BarrelRings position={[0, 0.028, -0.1]} radius={0.0155} count={2} spacing={0.028} />
      <GlowRing position={[0, 0.028, -0.14]} radius={0.016} tube={0.004} color={colors.accentColor} />
      <Grip position={[0, -0.09, 0.03]} rotation={[0.4, 0, 0]} radius={0.02} length={0.095} color={colors.secondaryColor} />
      <GripRidges position={[0, -0.09, 0.03]} rotation={[0.4 + Math.PI / 2, 0, 0]} direction={[0, Math.cos(0.4), Math.sin(0.4)]} radius={0.022} color={colors.primaryColor} />
      <TriggerGuard position={[0, -0.045, 0.045]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.035, 0.05]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.028, -0.17]} muzzleRef={muzzleRef} />
    </group>
  );
}

/** Matching dual pistols, mirrored, each with its own animated chamber. Alternating fire. */
export function DualSplashersModel({ ammoFraction, colors, muzzleRef, secondaryMuzzleRef }: WeaponModelProps) {
  return (
    <group>
      <group position={[0.065, 0, 0]}>
        <SplasherUnit colors={colors} ammoFraction={ammoFraction} muzzleRef={muzzleRef} />
      </group>
      <group position={[-0.065, 0, 0]}>
        <SplasherUnit colors={colors} ammoFraction={ammoFraction} muzzleRef={secondaryMuzzleRef} />
      </group>
    </group>
  );
}
