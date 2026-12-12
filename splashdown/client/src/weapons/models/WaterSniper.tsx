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

/** Long slim barrel, raised scope, slim reservoir spine. One shot, total soak. */
export function WaterSniperModel({ ammoFraction, colors, muzzleRef }: WeaponModelProps) {
  return (
    <group>
      <Body position={[0, 0.02, -0.18]} args={[0.034, 0.42, 0]} color={colors.primaryColor} shape="capsule" rotation={[Math.PI / 2, 0, 0]} />
      <PanelSeam position={[0, 0.034, -0.18]} length={0.4} />
      <ScrewDetail position={[0.024, 0.02, -0.07]} />
      <ScrewDetail position={[0.024, 0.02, -0.29]} />
      <BarrelRings position={[0, 0.02, -0.36]} radius={0.036} count={1} spacing={0} />
      <MetalPart position={[0, 0.02, -0.44]} rotation={[Math.PI / 2, 0, 0]} args={[0.018, 0.018, 0.14]} />
      <BarrelRings position={[0, 0.02, -0.44]} radius={0.0205} count={3} spacing={0.038} color="#2a3542" />
      <GlowRing position={[0, 0.02, -0.51]} radius={0.02} tube={0.005} color={colors.accentColor} />
      <Reservoir
        position={[0, 0.065, -0.1]}
        rotation={[Math.PI / 2, 0, 0]}
        radius={0.022}
        length={0.2}
        shellColor={colors.reservoirColor}
        waterColor={colors.reservoirColor}
        glowColor={colors.emissiveColor}
        fillLevel={ammoFraction}
        flowSpeed={0.6}
      />
      <ReservoirCollar position={[0, 0.065, 0]} radius={0.022} />
      <ReservoirCollar position={[0, 0.065, -0.2]} radius={0.022} />
      <WaterLevelTicks position={[0.028, 0.065, -0.1]} axis={[0, 0, 1]} count={4} spacing={0.03} />
      {/* Scope */}
      <MetalPart position={[0, 0.095, -0.08]} rotation={[Math.PI / 2, 0, 0]} args={[0.02, 0.02, 0.14]} color="#2a3542" />
      <BarrelRings position={[0, 0.095, -0.1]} radius={0.0215} count={2} spacing={0.05} color="#3a4654" />
      <mesh position={[0, 0.095, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.021, 0.004, 8, 20]} />
        <meshStandardMaterial color={colors.accentColor} emissive={colors.accentColor} emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0, 0.055, -0.08]}>
        <boxGeometry args={[0.012, 0.03, 0.012]} />
        <meshPhysicalMaterial color="#2a3542" roughness={0.3} metalness={0.6} />
      </mesh>
      <Grip position={[0, -0.1, 0.04]} rotation={[0.3, 0, 0]} radius={0.028} length={0.14} color={colors.secondaryColor} />
      <GripRidges position={[0, -0.1, 0.04]} rotation={[0.3 + Math.PI / 2, 0, 0]} direction={[0, Math.cos(0.3), Math.sin(0.3)]} radius={0.03} color={colors.primaryColor} />
      <TriggerGuard position={[0, -0.04, 0.06]} color={colors.secondaryColor} />
      <Trigger position={[0, -0.02, 0.07]} color={colors.secondaryColor} />
      <MuzzleAnchor position={[0, 0.02, -0.53]} muzzleRef={muzzleRef} />
    </group>
  );
}
