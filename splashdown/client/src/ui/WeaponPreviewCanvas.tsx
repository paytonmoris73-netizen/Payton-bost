import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bounds, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { WeaponId, SkinColorSet } from '@splashdown/shared';
import { WEAPON_MODEL_REGISTRY } from '../weapons/models/registry';

export function WeaponPreviewCanvas({ weaponId, colors }: { weaponId: WeaponId; colors: SkinColorSet }) {
  const Model = WEAPON_MODEL_REGISTRY[weaponId];
  return (
    <Canvas camera={{ position: [0.5, 0.3, 0.6], fov: 35 }} dpr={[1, 1.75]}>
      <Suspense fallback={null}>
        <Environment resolution={128}>
          <Lightformer intensity={2.6} color="#ffffff" position={[0, 2, 2]} scale={[3, 3, 1]} />
          <Lightformer intensity={1.6} color="#4fd6ff" position={[-2, 1, -1]} scale={[2, 2, 1]} rotation={[0, Math.PI / 2, 0]} />
          <Lightformer intensity={1.6} color="#bfe9ff" position={[2, 1, -1]} scale={[2, 2, 1]} rotation={[0, -Math.PI / 2, 0]} />
        </Environment>
        <ambientLight intensity={0.5} />
        <directionalLight position={[2, 3, 2]} intensity={1.8} />
        {/* Bounds auto-frames whatever size the weapon is — a tiny pistol and
            a 0.5m-long rifle both fill the preview nicely without per-weapon
            tuning. */}
        <Bounds key={weaponId} fit clip observe margin={1.35}>
          <group rotation={[0, Math.PI * 0.82, 0]}>
            <Model ammoFraction={0.85} charge={0} colors={colors} />
          </group>
        </Bounds>
        <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={2.4} />
      </Suspense>
    </Canvas>
  );
}
