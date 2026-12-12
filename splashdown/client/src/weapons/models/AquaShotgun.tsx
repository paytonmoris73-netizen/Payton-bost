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

/** Wide double-barrel, chunky dual side-tanks, short stock. Devastating up close. */
export function AquaShotgunModel({ ammoFraction, colors, muzzleRef }: WeaponModelProps) {
  return (
    <group>
      <Body position={[0, 0.03, -0.08]} args={[0.075, 0.18, 0.18]} color={colors.primaryColor} shape="box" />
      <MetalPart position={[-0.028, 0.045, -0.2]} rotation={[Math.PI / 2, 0, 0]} args={[0.026, 0.026, 0.14]} />
      <MetalPart position={[0.028, 0.045, -0.2]} rotation={[Math.PI / 2, 0, 0]} args={[0.026, 0.026, 0.14]} />
      <BarrelRings position={[-0.028, 0.045, -0.2]} radius={0.0285} tube={0.0055} count={2} spacing={0.05} color={colors.secondaryColor} />
      <BarrelRings position={[0.028, 0.045, -0.2]} radius={0.0285} tube={0.0055} count={2} spacing={0.05} color={colors.secondaryColor} />
      <GlowRing position={[-0.028, 0.045, -0.27]} radius={0.028} tube={0.006} color={colors.accentColor} />
      <GlowRing position={[0.028, 0.045, -0.27]} radius={0.028} tube={0.006} color={colors.accentColor} />
      <Reservoir
        position={[-0.06, -0.01, -0.02]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.03}
        length={0.09}
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
      />
      <ReservoirCollar position={[-0.06, -0.01, 0.025]} radius={0.03} />
      <ReservoirCollar position={[-0.06, -0.01, -0.065]} radius={0.03} />
      <WaterLevelTicks position={[-0.094, -0.01, -0.02]} axis={[0, 0, 1]} count={4} spacing={0.018} />
      <Reservoir
        position={[0.06, -0.01, -0.02]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.03}
        length={0.09}
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
      />
      <ReservoirCollar position={[0.06, -0.01, 0.025]} radius={0.03} />
      <ReservoirCollar position={[0.06, -0.01, -0.065]} radius={0.03} />
      <WaterLevelTicks position={[0.094, -0.01, -0.02]} axis={[0, 0, 1]} count={4} spacing={0.018} />
      <TrimPart position={[0, 0.0, 0.03]} args={[0.08, 0.07, 0.1]} color={colors.secondaryColor} shape="box" />
      <PanelSeam position={[0, 0.0, 0.03]} rotation={[0, Math.PI / 2, 0]} length={0.08} />
      <ScrewDetail position={[0.042, 0.015, 0.03]} rotation={[0, 0, Math.PI / 2]} />
      <ScrewDetail position={[0.042, -0.015, 0.03]} rotation={[0, 0, Math.PI / 2]} />
      <Grip position={[0, -0.14, 0.07]} rotation={[0.35, 0, 0]} radius={0.03} length={0.15} color={colors.secondaryColor} />
      <GripRidges
        position={[0, -0.14, 0.07]}
        rotation={[0.35 + Math.PI / 2, 0, 0]}
        direction={[0, Math.cos(0.35), Math.sin(0.35)]}
        radius={0.032}
        count={4}
        spacing={0.024}
        color={colors.primaryColor}
      />
      <TriggerGuard position={[0, -0.07, 0.07]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.05, 0.08]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.045, -0.29]} muzzleRef={muzzleRef} />
    </group>
  );
}
