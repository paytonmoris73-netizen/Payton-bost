import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { glossyBodyProps, trimProps, energyGlowProps, metalProps, rubberProps, ReservoirGlassMaterial, WaterVolume } from '../../materials/weaponMaterials';

type Vec3 = [number, number, number];

export function Body({
  position = [0, 0, 0] as Vec3,
  rotation = [0, 0, 0] as Vec3,
  args,
  color,
  shape = 'capsule',
}: {
  position?: Vec3;
  rotation?: Vec3;
  args: Vec3; // [radius, length, extra] for capsule/cylinder, [x,y,z] for box
  color: string;
  shape?: 'capsule' | 'cylinder' | 'box' | 'sphere';
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      {shape === 'capsule' && <capsuleGeometry args={[args[0], args[1], 6, 12]} />}
      {shape === 'cylinder' && <cylinderGeometry args={[args[0], args[1], args[2] ?? args[0], 16]} />}
      {shape === 'box' && <boxGeometry args={args} />}
      {shape === 'sphere' && <sphereGeometry args={[args[0], 20, 16]} />}
      <meshPhysicalMaterial {...glossyBodyProps(color)} />
    </mesh>
  );
}

export function TrimPart({
  position = [0, 0, 0] as Vec3,
  rotation = [0, 0, 0] as Vec3,
  args,
  color,
  shape = 'box',
}: {
  position?: Vec3;
  rotation?: Vec3;
  args: Vec3;
  color: string;
  shape?: 'box' | 'cylinder' | 'capsule';
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      {shape === 'box' && <boxGeometry args={args} />}
      {shape === 'cylinder' && <cylinderGeometry args={[args[0], args[1], args[2] ?? args[0], 14]} />}
      {shape === 'capsule' && <capsuleGeometry args={[args[0], args[1], 5, 10]} />}
      <meshPhysicalMaterial {...trimProps(color)} />
    </mesh>
  );
}

export function MetalPart({
  position = [0, 0, 0] as Vec3,
  rotation = [0, 0, 0] as Vec3,
  args,
  color,
  shape = 'cylinder',
}: {
  position?: Vec3;
  rotation?: Vec3;
  args: Vec3;
  color?: string;
  shape?: 'cylinder' | 'torus';
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      {shape === 'cylinder' && <cylinderGeometry args={[args[0], args[1], args[2] ?? args[0], 20]} />}
      {shape === 'torus' && <torusGeometry args={[args[0], args[1], 10, 24]} />}
      <meshStandardMaterial {...metalProps(color)} />
    </mesh>
  );
}

export function GlowRing({
  position = [0, 0, 0] as Vec3,
  rotation = [Math.PI / 2, 0, 0] as Vec3,
  radius,
  tube,
  color,
  pulse = 0,
}: {
  position?: Vec3;
  rotation?: Vec3;
  radius: number;
  tube: number;
  color: string;
  pulse?: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const mat = ref.current?.material as THREE.MeshStandardMaterial | undefined;
    if (mat) mat.emissiveIntensity = 1.4 + Math.sin(clock.elapsedTime * 4) * 0.3 + pulse * 2.5;
  });
  return (
    <mesh ref={ref} position={position} rotation={rotation}>
      <torusGeometry args={[radius, tube, 10, 28]} />
      <meshStandardMaterial {...energyGlowProps(color)} />
    </mesh>
  );
}

export function Grip({
  position = [0, -0.14, 0.05] as Vec3,
  rotation = [0.32, 0, 0] as Vec3,
  radius = 0.028,
  length = 0.15,
  color,
}: {
  position?: Vec3;
  rotation?: Vec3;
  radius?: number;
  length?: number;
  color: string;
}) {
  return <Body position={position} rotation={rotation} args={[radius, length, 0]} color={color} shape="capsule" />;
}

export function Trigger({ position = [0.02, -0.05, 0.08] as Vec3, color }: { position?: Vec3; color: string }) {
  return (
    <mesh position={position} rotation={[0.5, 0, 0]} castShadow>
      <boxGeometry args={[0.012, 0.05, 0.012]} />
      <meshPhysicalMaterial {...trimProps(color)} />
    </mesh>
  );
}

export function TriggerGuard({ position = [0, -0.07, 0.07] as Vec3, color }: { position?: Vec3; color: string }) {
  return (
    <mesh position={position} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.045, 0.006, 8, 16, Math.PI * 1.3]} />
      <meshPhysicalMaterial {...trimProps(color)} />
    </mesh>
  );
}

export function Reservoir({
  position = [0, 0, 0] as Vec3,
  rotation = [0, 0, 0] as Vec3,
  radius,
  length,
  shellColor,
  waterColor,
  glowColor,
  fillLevel,
  flowSpeed = 1,
  shape = 'capsule',
}: {
  position?: Vec3;
  rotation?: Vec3;
  radius: number;
  length: number;
  shellColor: string;
  waterColor: string;
  glowColor: string;
  fillLevel: number;
  flowSpeed?: number;
  shape?: 'capsule' | 'sphere';
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh renderOrder={2}>
        {shape === 'capsule' ? (
          <capsuleGeometry args={[radius, length, 8, 16]} />
        ) : (
          <sphereGeometry args={[radius, 24, 20]} />
        )}
        <ReservoirGlassMaterial color={shellColor} />
      </mesh>
      <group scale={0.88} renderOrder={1}>
        <WaterVolume color={waterColor} glowColor={glowColor} fillLevel={fillLevel} flowSpeed={flowSpeed}>
          {shape === 'capsule' ? (
            <capsuleGeometry args={[radius, length, 8, 16]} />
          ) : (
            <sphereGeometry args={[radius, 24, 20]} />
          )}
        </WaterVolume>
      </group>
    </group>
  );
}

export function MuzzleAnchor({ position, muzzleRef }: { position: Vec3; muzzleRef?: React.Ref<THREE.Group> }) {
  return <group ref={muzzleRef} position={position} />;
}

/**
 * A row of thin metal rings stepped along `direction` from `position` —
 * barrel reinforcement bands, reservoir connector ribs, etc. `rotation`
 * orients every ring the same way (torus geometry lies flat in its local
 * XY plane, so match it to whichever axis the barrel/body runs along).
 */
export function BarrelRings({
  position = [0, 0, 0] as Vec3,
  rotation = [Math.PI / 2, 0, 0] as Vec3,
  direction = [0, 0, 1] as Vec3,
  radius,
  tube = 0.006,
  color,
  count = 3,
  spacing = 0.05,
}: {
  position?: Vec3;
  rotation?: Vec3;
  direction?: Vec3;
  radius: number;
  tube?: number;
  color?: string;
  count?: number;
  spacing?: number;
}) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const o = (i - (count - 1) / 2) * spacing;
        const p: Vec3 = [position[0] + direction[0] * o, position[1] + direction[1] * o, position[2] + direction[2] * o];
        return (
          <mesh key={i} position={p} rotation={rotation}>
            <torusGeometry args={[radius, tube, 8, 20]} />
            <meshStandardMaterial {...metalProps(color)} />
          </mesh>
        );
      })}
    </>
  );
}

/** A thin metal band hugging the reservoir right where it meets the body — reads as a real mechanical clamp instead of a floating tank. A ring, not a disc, so it doesn't read as a flat plate at a grazing viewing angle. */
export function ReservoirCollar({
  position = [0, 0, 0] as Vec3,
  rotation = [Math.PI / 2, 0, 0] as Vec3,
  radius,
  color,
}: {
  position?: Vec3;
  rotation?: Vec3;
  radius: number;
  color?: string;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <torusGeometry args={[radius * 1.04, radius * 0.16, 10, 24]} />
      <meshStandardMaterial {...metalProps(color)} />
    </mesh>
  );
}

/** Small raised graduation marks along a reservoir, like a real water-level gauge. */
export function WaterLevelTicks({
  position = [0, 0, 0] as Vec3,
  rotation = [0, 0, 0] as Vec3,
  axis = [0, 1, 0] as Vec3,
  count = 5,
  spacing = 0.028,
  tickLength = 0.014,
  color = '#2a4a6a',
}: {
  position?: Vec3;
  rotation?: Vec3;
  axis?: Vec3;
  count?: number;
  spacing?: number;
  tickLength?: number;
  color?: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      {Array.from({ length: count }, (_, i) => {
        const o = (i - (count - 1) / 2) * spacing;
        return (
          <mesh key={i} position={[axis[0] * o, axis[1] * o, axis[2] * o]}>
            <boxGeometry args={[tickLength, 0.004, 0.004]} />
            <meshStandardMaterial color={color} roughness={0.5} metalness={0.3} />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Rubber grip-wrap ridges — thin bands stepped along `direction` for tactile
 * texture and material variety. Like BarrelRings, `rotation` is applied
 * directly to each ring (torus geometry's hole runs through local Z by
 * default) — pass the full composed rotation needed to align that hole with
 * the grip's own long axis, e.g. the grip's own tilt plus a +90° conversion
 * around X if the grip runs along local Y.
 */
export function GripRidges({
  position = [0, -0.14, 0.05] as Vec3,
  rotation = [0.32 + Math.PI / 2, 0, 0] as Vec3,
  // Matches Grip's default 0.32 rad tilt so rings step along the grip's actual (tilted) centerline, not the untilted Y axis.
  direction = [0, Math.cos(0.32), Math.sin(0.32)] as Vec3,
  radius,
  count = 4,
  spacing = 0.022,
  color,
}: {
  position?: Vec3;
  rotation?: Vec3;
  direction?: Vec3;
  radius: number;
  count?: number;
  spacing?: number;
  color?: string;
}) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const o = (i - (count - 1) / 2) * spacing;
        const p: Vec3 = [position[0] + direction[0] * o, position[1] + direction[1] * o, position[2] + direction[2] * o];
        return (
          <mesh key={i} position={p} rotation={rotation}>
            <torusGeometry args={[radius, 0.0045, 6, 16]} />
            <meshStandardMaterial {...rubberProps(color)} />
          </mesh>
        );
      })}
    </>
  );
}

/** A small screw/rivet head — scattered across panels for close-up mechanical detail. */
export function ScrewDetail({
  position = [0, 0, 0] as Vec3,
  rotation = [0, 0, 0] as Vec3,
  radius = 0.009,
  color = '#8a97a3',
}: {
  position?: Vec3;
  rotation?: Vec3;
  radius?: number;
  color?: string;
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <cylinderGeometry args={[radius, radius, radius * 0.5, 10]} />
      <meshStandardMaterial {...metalProps(color)} />
    </mesh>
  );
}

/** A thin recessed seam line — breaks up large body panels so they read as assembled parts, not one blob. */
export function PanelSeam({
  position = [0, 0, 0] as Vec3,
  rotation = [0, 0, 0] as Vec3,
  length,
  color = '#17293f',
}: {
  position?: Vec3;
  rotation?: Vec3;
  length: number;
  color?: string;
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={[length, 0.003, 0.003]} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.2} />
    </mesh>
  );
}
