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

/** Small ergonomic grip, teardrop chamber, stub barrel. Lightweight and quick. */
export function SplashPistolModel({ ammoFraction, colors, muzzleRef }: WeaponModelProps) {
  return (
    <group>
      <Body position={[0, 0.02, -0.03]} args={[0.034, 0.07, 0]} color={colors.primaryColor} shape="capsule" rotation={[Math.PI / 2, 0, 0]} />
      <PanelSeam position={[0, 0.02, -0.03]} rotation={[0, Math.PI / 2, 0]} length={0.06} />
      <ScrewDetail position={[0.021, 0.02, -0.015]} rotation={[0, 0, Math.PI / 2]} radius={0.006} />
      <Reservoir
        position={[0, 0.03, -0.02]}
        radius={0.038}
        length={0.02}
        shape="sphere"
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
        flowSpeed={1.3}
      />
      {/* Equatorial band on the spherical tank, standing in for a reservoir collar. */}
      <ReservoirCollar position={[0, 0.03, -0.02]} radius={0.038} />
      <WaterLevelTicks position={[0.041, 0.03, -0.02]} axis={[0, 0, 1]} count={3} spacing={0.016} tickLength={0.01} />
      <MetalPart position={[0, 0.03, -0.12]} rotation={[Math.PI / 2, 0, 0]} args={[0.016, 0.016, 0.1]} />
      <BarrelRings position={[0, 0.03, -0.11]} radius={0.0185} tube={0.0045} count={2} spacing={0.04} color={colors.secondaryColor} />
      <GlowRing position={[0, 0.03, -0.17]} radius={0.018} tube={0.005} color={colors.accentColor} />
      <Grip position={[0, -0.1, 0.03]} rotation={[0.42, 0, 0]} radius={0.023} length={0.11} color={colors.secondaryColor} />
      <GripRidges
        position={[0, -0.1, 0.03]}
        rotation={[0.42 + Math.PI / 2, 0, 0]}
        direction={[0, Math.cos(0.42), Math.sin(0.42)]}
        radius={0.025}
        count={3}
        spacing={0.02}
        color={colors.primaryColor}
      />
      <TriggerGuard position={[0, -0.05, 0.05]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.04, 0.06]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.03, -0.2]} muzzleRef={muzzleRef} />
    </group>
  );
}
