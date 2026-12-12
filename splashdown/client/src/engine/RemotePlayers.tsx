import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { WEAPON_DATA, defaultLoadout, type NetPlayerState } from '@splashdown/shared';
import { usePlayerStore } from '../state/playerStore';
import { WEAPON_MODEL_REGISTRY } from '../weapons/models/registry';
import type { Group } from 'three';

function hashColor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return `hsl(${h}, 70%, 65%)`;
}

const SMOOTH_SPEED = 14; // higher = snappier; lower = smoother but laggier
const SNAP_DISTANCE = 4; // beyond this (teleport/respawn), snap instantly instead of visibly sliding

export function RemotePlayers() {
  const remotePlayers = usePlayerStore((s) => s.remotePlayers);
  const players = Object.values(remotePlayers);

  return (
    <>
      {players.map((p) => (
        <RemotePlayerAvatar key={p.id} player={p} />
      ))}
    </>
  );
}

function RemotePlayerAvatar({ player }: { player: NetPlayerState }) {
  const groupRef = useRef<Group>(null);
  const smoothed = useRef({ x: player.position.x, y: player.position.y, z: player.position.z, yaw: player.yaw });

  // Network position/yaw updates arrive in discrete ~55ms steps from the
  // server; lerping toward them every rendered frame (instead of snapping
  // the transform straight to each update) removes the visible jitter.
  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const s = smoothed.current;
    const target = player.position;
    const dist = Math.hypot(target.x - s.x, target.y - s.y, target.z - s.z);
    const alpha = dist > SNAP_DISTANCE ? 1 : 1 - Math.exp(-delta * SMOOTH_SPEED);

    s.x += (target.x - s.x) * alpha;
    s.y += (target.y - s.y) * alpha;
    s.z += (target.z - s.z) * alpha;

    let yawDiff = player.yaw - s.yaw;
    yawDiff = Math.atan2(Math.sin(yawDiff), Math.cos(yawDiff)); // shortest angular path
    s.yaw += yawDiff * alpha;

    g.position.set(s.x, s.y, s.z);
    g.rotation.y = s.yaw;
  });

  const def = WEAPON_DATA[player.weaponId];
  const Model = WEAPON_MODEL_REGISTRY[player.weaponId];
  const colors = def.visuals;
  const loadout = defaultLoadout();
  void loadout;

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <capsuleGeometry args={[0.32, 1.1, 8, 16]} />
        <meshStandardMaterial color={hashColor(player.id)} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#f4f8ff" roughness={0.4} />
      </mesh>
      <group position={[0.22, 1.25, 0.18]} rotation={[0, Math.PI, 0]} scale={1.15}>
        <Model ammoFraction={1} charge={0} colors={colors} />
      </group>
      <Html position={[0, 2.05, 0]} center distanceFactor={10} occlude={false}>
        <div
          style={{
            color: '#eaf6ff',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 13,
            fontWeight: 600,
            textShadow: '0 1px 4px rgba(0,0,0,0.6)',
            whiteSpace: 'nowrap',
            textAlign: 'center',
          }}
        >
          <div>{player.name}</div>
          <div
            style={{
              width: 46,
              height: 4,
              background: 'rgba(10,20,35,0.5)',
              borderRadius: 2,
              margin: '3px auto 0',
              overflow: 'hidden',
            }}
          >
            <div style={{ width: `${Math.max(0, player.health)}%`, height: '100%', background: '#4fe3ff' }} />
          </div>
        </div>
      </Html>
    </group>
  );
}
