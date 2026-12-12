import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useSettingsStore } from '../state/settingsStore';

const SHADOW_MAP_SIZE: Record<'off' | 'low' | 'medium' | 'high', number> = { off: 512, low: 1024, medium: 2048, high: 4096 };

const OBSTACLES: Array<{ pos: [number, number, number]; size: [number, number, number]; color: string }> = [
  { pos: [6, 0.6, 4], size: [2.4, 1.2, 2.4], color: '#dfe9f5' },
  { pos: [-7, 0.5, -3], size: [2, 1, 4], color: '#e6f0fb' },
  { pos: [0, 0.4, -10], size: [6, 0.8, 1.2], color: '#d8e6f7' },
  { pos: [10, 0.7, -8], size: [2, 1.4, 2], color: '#e0ecf9' },
  { pos: [-10, 0.5, 9], size: [3, 1, 1.4], color: '#e6f0fb' },
  { pos: [3, 0.45, 11], size: [1.4, 0.9, 1.4], color: '#dfe9f5' },
];

export function Arena() {
  const graphics = useSettingsStore((s) => s.applied.graphics);
  const shadowSize = SHADOW_MAP_SIZE[graphics.shadowQuality];
  const fogFar = graphics.viewDistance;
  const fogNear = fogFar * 0.22;

  return (
    <>
      {/* Self-contained environment map (no external HDR fetch) — just enough
          soft colored light panels for the glossy/transmissive weapon
          materials to pick up believable reflections. */}
      <Environment resolution={256}>
        <Lightformer intensity={2.2} color="#bfe9ff" position={[0, 8, -6]} scale={[14, 6, 1]} />
        <Lightformer intensity={1.4} color="#4fd6ff" position={[-8, 3, 4]} scale={[6, 6, 1]} rotation={[0, Math.PI / 2, 0]} />
        <Lightformer intensity={1.4} color="#ffffff" position={[8, 3, 4]} scale={[6, 6, 1]} rotation={[0, -Math.PI / 2, 0]} />
        <Lightformer intensity={0.8} color="#1a5fe0" position={[0, -3, 5]} scale={[10, 4, 1]} rotation={[Math.PI, 0, 0]} />
      </Environment>
      <color attach="background" args={['#9fd4f0']} />
      <ambientLight intensity={1.1} />
      <directionalLight
        position={[12, 18, 8]}
        intensity={2.2}
        color="#eaf6ff"
        castShadow={graphics.shadowQuality !== 'off'}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <hemisphereLight args={['#eaf6ff', '#1a2f4a', 1.1]} />
      <fog attach="fog" args={['#9fd4f0', fogNear, fogFar]} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[56, 56, 1, 1]} />
        <meshStandardMaterial color="#cfe6f7" roughness={0.75} metalness={0.05} />
      </mesh>

      {/* Low boundary walls so shots and players stay inside the arena. */}
      {[0, 1, 2, 3].map((i) => {
        const angle = (i / 4) * Math.PI * 2;
        const dist = 27.5;
        return (
          <mesh key={i} position={[Math.sin(angle) * dist, 1.2, Math.cos(angle) * dist]} rotation={[0, angle, 0]} receiveShadow>
            <boxGeometry args={[56, 2.4, 0.6]} />
            <meshStandardMaterial color="#aed4ee" roughness={0.6} metalness={0.1} transparent opacity={0.85} />
          </mesh>
        );
      })}

      {OBSTACLES.map((o, i) => (
        <mesh key={i} position={o.pos} castShadow receiveShadow>
          <boxGeometry args={o.size} />
          <meshPhysicalMaterial color={o.color} roughness={0.35} metalness={0.1} clearcoat={0.6} />
        </mesh>
      ))}

      {/* Decorative central splash pool */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4, 48]} />
        <meshPhysicalMaterial color="#49c8ff" roughness={0.05} metalness={0.1} transparent opacity={0.6} />
      </mesh>
    </>
  );
}

export const ARENA_BOUNDS = new THREE.Box3(new THREE.Vector3(-27, 0, -27), new THREE.Vector3(27, 10, 27));
