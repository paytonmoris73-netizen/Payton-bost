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
  PanelSeam,
} from './parts';

/** Round bulbous reservoir, ring-shaped barrel tip, orb motif. Floats bubbles, not streams. */
export function BubbleGunModel({ ammoFraction, colors, muzzleRef }: WeaponModelProps) {
  return (
    <group>
      <Body position={[0, 0.02, -0.06]} args={[0.045, 0.1, 0]} color={colors.primaryColor} shape="capsule" rotation={[Math.PI / 2, 0, 0]} />
      <PanelSeam position={[0, 0.02, -0.06]} rotation={[0, Math.PI / 2, 0]} length={0.08} />
      <ScrewDetail position={[0.028, 0.02, -0.04]} rotation={[0, 0, Math.PI / 2]} radius={0.007} />
      <Reservoir
        position={[0, 0.07, -0.05]}
        radius={0.07}
        length={0}
        shape="sphere"
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
        flowSpeed={0.7}
      />
      {/* Equatorial band on the orb tank, standing in for a reservoir collar. */}
      <ReservoirCollar position={[0, 0.07, -0.05]} radius={0.07} />
      <WaterLevelTicks position={[0.075, 0.07, -0.05]} axis={[0, 0, 1]} count={4} spacing={0.022} />
      <MetalPart position={[0, 0.03, -0.17]} rotation={[Math.PI / 2, 0, 0]} args={[0.02, 0.02, 0.1]} />
      <BarrelRings position={[0, 0.03, -0.145]} radius={0.0225} tube={0.005} count={2} spacing={0.03} color={colors.secondaryColor} />
      <GlowRing position={[0, 0.03, -0.24]} radius={0.04} tube={0.012} color={colors.accentColor} />
      <GlowRing position={[0, 0.03, -0.21]} radius={0.03} tube={0.007} color={colors.accentColor} pulse={0.2} />
      <Grip position={[0, -0.12, 0.04]} rotation={[0.38, 0, 0]} radius={0.027} length={0.13} color={colors.secondaryColor} />
      <GripRidges
        position={[0, -0.12, 0.04]}
        rotation={[0.38 + Math.PI / 2, 0, 0]}
        direction={[0, Math.cos(0.38), Math.sin(0.38)]}
        radius={0.029}
        count={4}
        spacing={0.022}
        color={colors.primaryColor}
      />
      <TriggerGuard position={[0, -0.06, 0.06]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.045, 0.07]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.03, -0.25]} muzzleRef={muzzleRef} />
    </group>
  );
}
