import { Canvas } from '@react-three/fiber';
import { VfxManager } from '../vfx/VfxManager';
import { useNetSync } from '../net/useNetSync';
import { useSettingsStore } from '../state/settingsStore';
import { useMapStore } from '../state/mapStore';
import { getMapDefinition } from './maps/registry';
import { FirstPersonRig } from './FirstPersonRig';
import { RemotePlayers } from './RemotePlayers';
import { WeaponRig } from '../weapons/WeaponRig';
import { ResolutionController } from './ResolutionController';
import { FrameRateController } from './FrameRateController';
import { ViewportFrame } from './ViewportFrame';

function GameWorld() {
  useNetSync();
  const selectedMapId = useMapStore((s) => s.selectedMapId);
  // getMapDefinition falls back to the default map for any id that is
  // unavailable or not yet built, so this is always a real, renderable map.
  const MapComponent = getMapDefinition(selectedMapId).component!;
  return (
    <>
      <MapComponent />
      <RemotePlayers />
      <FirstPersonRig weaponSlot={<WeaponRig />} />
    </>
  );
}

export function GameCanvas() {
  // Antialiasing is a WebGL context creation flag — it can't be toggled on a
  // live context, so changing it remounts the canvas (the `key` below).
  const antialiasing = useSettingsStore((s) => s.applied.graphics.antialiasing);
  const shadowsEnabled = useSettingsStore((s) => s.applied.graphics.shadowQuality !== 'off');

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#04070a', overflow: 'hidden' }}>
      <ViewportFrame>
        <Canvas
          key={antialiasing ? 'aa-on' : 'aa-off'}
          shadows={shadowsEnabled}
          gl={{ antialias: antialiasing, powerPreference: 'high-performance' }}
          dpr={1}
          frameloop="always"
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <ResolutionController />
          <FrameRateController />
          <VfxManager>
            <GameWorld />
          </VfxManager>
        </Canvas>
      </ViewportFrame>
    </div>
  );
}
