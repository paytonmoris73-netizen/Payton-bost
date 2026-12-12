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

/** Compact blocky body, short barrel, boxy under-reservoir. The reliable starter. */
export function WaterBlasterModel({ ammoFraction, colors, muzzleRef }: WeaponModelProps) {
  return (
    <group>
      <Body position={[0, 0.03, -0.07]} args={[0.05, 0.16, 0.16]} color={colors.primaryColor} shape="box" />
      <TrimPart position={[0, 0.07, -0.07]} args={[0.052, 0.02, 0.17]} color={colors.secondaryColor} shape="box" />
      <PanelSeam position={[0, 0.03, -0.07]} length={0.16} />
      <ScrewDetail position={[0.022, 0.03, -0.01]} />
      <ScrewDetail position={[0.022, 0.03, -0.13]} />
      <MetalPart position={[0, 0.045, -0.22]} rotation={[Math.PI / 2, 0, 0]} args={[0.022, 0.022, 0.16]} />
      <BarrelRings position={[0, 0.045, -0.2]} radius={0.0235} count={2} spacing={0.07} color={colors.secondaryColor} />
      <GlowRing position={[0, 0.045, -0.3]} radius={0.025} tube={0.006} color={colors.accentColor} />
      <Reservoir
        position={[0, -0.01, -0.03]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.042}
        length={0.09}
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
      />
      <ReservoirCollar position={[0, -0.01, 0.015]} rotation={[Math.PI / 2, 0, 0]} radius={0.042} />
      <ReservoirCollar position={[0, -0.01, -0.075]} rotation={[Math.PI / 2, 0, 0]} radius={0.042} />
      <WaterLevelTicks position={[0.047, -0.01, -0.03]} axis={[0, 0, 1]} count={4} spacing={0.018} />
      <Grip color={colors.secondaryColor} />
      <GripRidges radius={0.03} color={colors.primaryColor} />
      <TriggerGuard color={colors.secondaryColor} />
      <Trigger color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.045, -0.32]} muzzleRef={muzzleRef} />
    </group>
  );
}
