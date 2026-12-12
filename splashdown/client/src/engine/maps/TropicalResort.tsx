import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useSettingsStore } from '../../state/settingsStore';
import { WaterVolume } from '../../materials/weaponMaterials';

const SHADOW_MAP_SIZE: Record<'off' | 'low' | 'medium' | 'high', number> = { off: 512, low: 1024, medium: 2048, high: 4096 };

type Vec3 = [number, number, number];

/** Trunk + a ring of flattened frond cones. Cheap, no textures, reads fine at FPS distance. */
function PalmTree({ position, scale = 1, rotationY = 0 }: { position: Vec3; scale?: number; rotationY?: number }) {
  const fronds = 6;
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.4, 0]} rotation={[0, 0, 0.06]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 2.8, 8]} />
        <meshStandardMaterial color="#8a6b4a" roughness={0.85} />
      </mesh>
      {Array.from({ length: fronds }, (_, i) => {
        const a = (i / fronds) * Math.PI * 2;
        return (
          <mesh key={i} position={[0, 2.8, 0]} rotation={[1.0, 0, a]} castShadow>
            <coneGeometry args={[0.32, 1.7, 5]} />
            <meshStandardMaterial color="#2f9e5a" roughness={0.7} />
          </mesh>
        );
      })}
      <mesh position={[0, 2.95, 0]}>
        <sphereGeometry args={[0.22, 8, 8]} />
        <meshStandardMaterial color="#3fb56a" roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Two-story resort building — a landmark + cover, with a lit window strip. */
function ResortBuilding({ position, rotationY = 0 }: { position: Vec3; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[9, 4.4, 5]} />
        <meshStandardMaterial color="#f5ead9" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.6, 2.51]}>
        <boxGeometry args={[7.6, 0.6, 0.05]} />
        <meshStandardMaterial color="#4fd6ff" emissive="#4fd6ff" emissiveIntensity={1.1} toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.2, 2.51]}>
        <boxGeometry args={[7.6, 0.6, 0.05]} />
        <meshStandardMaterial color="#4fd6ff" emissive="#4fd6ff" emissiveIntensity={1.1} toneMapped={false} />
      </mesh>
      <mesh position={[0, 4.55, 0]} castShadow>
        <boxGeometry args={[9.6, 0.3, 5.6]} />
        <meshStandardMaterial color="#e3d2b8" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Raised platform with a ramp-bridge down to ground level, giving elevation and a second sightline. */
function Platform({ position, rotationY = 0 }: { position: Vec3; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[6, 2.2, 6]} />
        <meshPhysicalMaterial color="#e6d9bf" roughness={0.6} metalness={0.05} />
      </mesh>
      <mesh position={[0, 2.25, 0]} receiveShadow>
        <boxGeometry args={[6.2, 0.1, 6.2]} />
        <meshPhysicalMaterial color="#d9cba8" roughness={0.5} clearcoat={0.4} />
      </mesh>
      {/* Ramp down one side */}
      <mesh position={[0, 1.05, 4.6]} rotation={[-0.42, 0, 0]} receiveShadow castShadow>
        <boxGeometry args={[3, 0.15, 4.6]} />
        <meshPhysicalMaterial color="#d9cba8" roughness={0.55} />
      </mesh>
    </group>
  );
}

/** Plank walkway with two low rails, connecting two raised points over open ground/water. */
function Bridge({ position, rotationY = 0, length = 10 }: { position: Vec3; rotationY?: number; length?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh receiveShadow castShadow>
        <boxGeometry args={[2.4, 0.18, length]} />
        <meshStandardMaterial color="#b8906a" roughness={0.75} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.15, 0.45, 0]}>
          <boxGeometry args={[0.08, 0.72, length]} />
          <meshStandardMaterial color="#9c7650" roughness={0.75} />
        </mesh>
      ))}
    </group>
  );
}

/** A thin animated water column using the same living-water shader as weapon reservoirs — a cheap, genuinely animated fountain jet instead of a static cylinder. */
function Fountain({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.3, 1.5, 0.5, 20]} />
        <meshPhysicalMaterial color="#dce8f2" roughness={0.3} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 0.08, 20]} />
        <meshPhysicalMaterial color="#49c8ff" roughness={0.1} transparent opacity={0.65} />
      </mesh>
      <group position={[0, 0.6, 0]} scale={0.5}>
        <WaterVolume color="#8fe4ff" glowColor="#bff3ff" fillLevel={1} flowSpeed={2.4}>
          <cylinderGeometry args={[0.1, 0.16, 2.2, 10]} />
        </WaterVolume>
      </group>
    </group>
  );
}

/** Low planter / sunbed cover cluster — resort-themed replacement for generic crates. */
function Planter({ position, rotationY = 0 }: { position: Vec3; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.8, 1.1]} />
        <meshPhysicalMaterial color="#e3d2b8" roughness={0.6} clearcoat={0.3} />
      </mesh>
      <mesh position={[0, 0.82, 0]}>
        <boxGeometry args={[2.0, 0.26, 0.9]} />
        <meshStandardMaterial color="#2f9e5a" roughness={0.8} />
      </mesh>
    </group>
  );
}

const PLATFORM_POS: Vec3[] = [
  [14, 0, 14],
  [-14, 0, 14],
  [14, 0, -14],
  [-14, 0, -14],
];

const PALM_POS: Array<{ pos: Vec3; scale: number; rot: number }> = [
  { pos: [9.5, 0, 9.5], scale: 1, rot: 0.3 },
  { pos: [-9.5, 0, 9.5], scale: 1.1, rot: -0.4 },
  { pos: [9.5, 0, -9.5], scale: 0.95, rot: 1.1 },
  { pos: [-9.5, 0, -9.5], scale: 1.05, rot: -1.0 },
  { pos: [16, 0, 4], scale: 1, rot: 0.6 },
  { pos: [-16, 0, -4], scale: 1, rot: -0.2 },
  { pos: [4, 0, 16], scale: 0.9, rot: 2.1 },
  { pos: [-4, 0, -16], scale: 1, rot: 0.9 },
];

const PLANTER_POS: Array<{ pos: Vec3; rot: number }> = [
  [12, 0, 0, 0],
  [-12, 0, 0, Math.PI],
  [0, 0, 19, Math.PI / 2],
  [0, 0, -12, -Math.PI / 2],
].map(([x, y, z, rot]) => ({ pos: [x, y, z] as Vec3, rot }));

export function TropicalResort() {
  const graphics = useSettingsStore((s) => s.applied.graphics);
  const shadowSize = SHADOW_MAP_SIZE[graphics.shadowQuality];
  const fogFar = graphics.viewDistance;
  const fogNear = fogFar * 0.22;

  const poolRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (poolRef.current) poolRef.current.position.y = 0.02 + Math.sin(clock.elapsedTime * 0.6) * 0.01;
  });

  return (
    <>
      <Environment resolution={256}>
        <Lightformer intensity={2.6} color="#ffe9c2" position={[0, 10, -4]} scale={[16, 7, 1]} />
        <Lightformer intensity={1.3} color="#4fd6ff" position={[-9, 3, 5]} scale={[6, 6, 1]} rotation={[0, Math.PI / 2, 0]} />
        <Lightformer intensity={1.3} color="#ffffff" position={[9, 3, 5]} scale={[6, 6, 1]} rotation={[0, -Math.PI / 2, 0]} />
        <Lightformer intensity={0.7} color="#ffb060" position={[0, -3, 6]} scale={[10, 4, 1]} rotation={[Math.PI, 0, 0]} />
      </Environment>
      <color attach="background" args={['#bfe3f5']} />
      <ambientLight intensity={1.15} />
      <directionalLight
        position={[14, 20, 10]}
        intensity={2.3}
        color="#fff3dc"
        castShadow={graphics.shadowQuality !== 'off'}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-near={1}
        shadow-camera-far={65}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
      />
      <hemisphereLight args={['#fff3dc', '#1a2f4a', 1.1]} />
      <fog attach="fog" args={['#bfe3f5', fogNear, fogFar]} />

      {/* Sandy deck */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[58, 58, 1, 1]} />
        <meshStandardMaterial color="#e8d8b0" roughness={0.85} metalness={0.02} />
      </mesh>

      {/* Perimeter — low resort wall */}
      {[0, 1, 2, 3].map((i) => {
        const angle = (i / 4) * Math.PI * 2;
        const dist = 28;
        return (
          <mesh key={i} position={[Math.sin(angle) * dist, 1.2, Math.cos(angle) * dist]} rotation={[0, angle, 0]} receiveShadow>
            <boxGeometry args={[58, 2.4, 0.6]} />
            <meshStandardMaterial color="#e3d2b8" roughness={0.6} metalness={0.05} transparent opacity={0.92} />
          </mesh>
        );
      })}

      {/* Central pool — offset from world origin (the player's spawn point) so
          spawn lands on dry deck instead of in the water. */}
      <group ref={poolRef} position={[0, 0.02, 10]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[6, 56]} />
          <meshPhysicalMaterial color="#2fb5e8" roughness={0.04} metalness={0.1} transparent opacity={0.72} clearcoat={1} />
        </mesh>
      </group>
      <mesh position={[0, -0.05, 10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[6, 6.6, 56]} />
        <meshStandardMaterial color="#f2ead6" roughness={0.6} />
      </mesh>

      {/* Fountains flanking the pool */}
      <Fountain position={[-9, 0, 10]} />
      <Fountain position={[9, 0, 10]} />

      {/* Resort buildings — landmarks + cover on two sides */}
      <ResortBuilding position={[0, 0, -23]} />
      <ResortBuilding position={[0, 0, 23]} rotationY={Math.PI} />

      {/* Raised corner platforms, each with a ramp down toward the center, linked
          into a full elevated ring by four bridges for a genuine second route. */}
      {PLATFORM_POS.map((p, i) => (
        <Platform key={i} position={p} rotationY={(Math.atan2(p[0], p[2]) + Math.PI) % (Math.PI * 2)} />
      ))}
      <Bridge position={[0, 2.25, 14]} rotationY={Math.PI / 2} length={24} />
      <Bridge position={[0, 2.25, -14]} rotationY={Math.PI / 2} length={24} />
      <Bridge position={[14, 2.25, 0]} length={24} />
      <Bridge position={[-14, 2.25, 0]} length={24} />

      {/* Low cover around the deck */}
      {PLANTER_POS.map((p, i) => (
        <Planter key={i} position={p.pos} rotationY={p.rot} />
      ))}
      <Planter position={[6, 0, 6]} rotationY={0.8} />
      <Planter position={[-6, 0, -6]} rotationY={0.8} />
      <Planter position={[6, 0, -6]} rotationY={-0.8} />
      <Planter position={[-6, 0, 6]} rotationY={-0.8} />

      {PALM_POS.map((p, i) => (
        <PalmTree key={i} position={p.pos} scale={p.scale} rotationY={p.rot} />
      ))}
    </>
  );
}

export const TROPICAL_RESORT_HALF_EXTENT = 27.5;
