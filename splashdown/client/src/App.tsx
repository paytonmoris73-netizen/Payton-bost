import { useEffect } from 'react';
import { GameCanvas } from './engine/GameCanvas';
import { ViewportFrame } from './engine/ViewportFrame';
import { HUD } from './ui/HUD';
import { InventoryScreen } from './ui/InventoryScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { ConfirmationBanner } from './ui/ConfirmationBanner';
import { PerfMonitor } from './ui/PerfMonitor';
import { useGameHotkeys } from './game/useGameHotkeys';
import { useUiStore } from './state/uiStore';
import { useSettingsStore } from './state/settingsStore';
import './ui/glass.css';

export default function App() {
  useGameHotkeys();
  const screen = useUiStore((s) => s.screen);
  const fullscreen = useSettingsStore((s) => s.applied.display.fullscreen);

  useEffect(() => {
    if (screen !== 'hud' && document.pointerLockElement) {
      document.exitPointerLock();
    }
  }, [screen]);

  useEffect(() => {
    if (fullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        // Browser denied it (no user gesture, or unsupported) — settings UI should reflect this.
      });
    } else if (!fullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, [fullscreen]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <GameCanvas />
      <ViewportFrame style={{ pointerEvents: 'none' }}>
        <HUD />
        <PerfMonitor />
      </ViewportFrame>
      <ConfirmationBanner />
      <InventoryScreen />
      <SettingsScreen />
    </div>
  );
}
