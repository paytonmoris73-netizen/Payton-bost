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

/** Elongated body, three stacked transparent chambers, finned barrel shroud. A rolling wave. */
export function TsunamiRifleModel({ ammoFraction, colors, muzzleRef }: WeaponModelProps) {
  return (
    <group>
      <Body position={[0, 0.02, -0.14]} args={[0.05, 0.3, 0]} color={colors.primaryColor} shape="capsule" rotation={[Math.PI / 2, 0, 0]} />
      <PanelSeam position={[0, 0.038, -0.14]} length={0.28} />
      <ScrewDetail position={[0.034, 0.02, -0.01]} radius={0.007} />
      <ScrewDetail position={[0.034, 0.02, -0.27]} radius={0.007} />
      <TrimPart position={[0, 0.02, 0.04]} args={[0.06, 0.08, 0.1]} color={colors.secondaryColor} shape="box" />
      <MetalPart position={[0, 0.045, -0.33]} rotation={[Math.PI / 2, 0, 0]} args={[0.026, 0.026, 0.16]} />
      <BarrelRings position={[0, 0.045, -0.32]} radius={0.0285} count={3} spacing={0.05} />
      {/* Barrel shroud fins */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.034, 0.045, -0.33]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.006, 0.05, 0.14]} />
          <meshPhysicalMaterial color={colors.secondaryColor} roughness={0.3} metalness={0.3} clearcoat={0.8} />
        </mesh>
      ))}
      <GlowRing position={[0, 0.045, -0.42]} radius={0.03} tube={0.007} color={colors.accentColor} />
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Reservoir
            position={[0, 0.075, -0.04 - i * 0.075]}
            radius={0.026}
            length={0.03}
            shape="sphere"
            shellColor={colors.reservoirColor}
            waterColor={colors.reservoirColor}
            glowColor={colors.emissiveColor}
            fillLevel={ammoFraction}
            flowSpeed={1 + i * 0.2}
          />
          <ReservoirCollar position={[0, 0.075, -0.04 - i * 0.075]} radius={0.026} />
          <WaterLevelTicks position={[0.03, 0.075, -0.04 - i * 0.075]} axis={[0, 0, 1]} count={2} spacing={0.014} tickLength={0.011} />
        </group>
      ))}
      <Grip position={[0, -0.14, 0.07]} rotation={[0.32, 0, 0]} radius={0.03} length={0.15} color={colors.secondaryColor} />
      <GripRidges position={[0, -0.14, 0.07]} radius={0.032} color={colors.primaryColor} />
      <TriggerGuard position={[0, -0.07, 0.07]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.055, 0.08]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.045, -0.44]} muzzleRef={muzzleRef} />
    </group>
  );
}
