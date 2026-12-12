import { usePerfStore } from '../state/perfStore';
import { useSettingsStore } from '../state/settingsStore';

export function PerfMonitor() {
  const show = useSettingsStore((s) => s.applied.graphics.showPerfMonitor);
  const fps = usePerfStore((s) => s.fps);
  const frameTimeMs = usePerfStore((s) => s.frameTimeMs);
  const latencyMs = usePerfStore((s) => s.latencyMs);
  const internalWidth = usePerfStore((s) => s.internalWidth);
  const internalHeight = usePerfStore((s) => s.internalHeight);
  const drawCalls = usePerfStore((s) => s.drawCalls);
  const dynamicScale = usePerfStore((s) => s.dynamicScaleMultiplier);

  if (!show) return null;

  const fpsColor = fps >= 55 ? '#4ade80' : fps >= 30 ? '#ffd36f' : '#ff6f6f';

  return (
    <div
      className="sd-hud"
      style={{
        position: 'absolute',
        top: 50,
        right: 24,
        pointerEvents: 'none',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 11,
        lineHeight: 1.6,
      }}
    >
      <div className="sd-glass-panel" style={{ padding: '10px 14px', minWidth: 150 }}>
        <div style={{ color: fpsColor, fontWeight: 700, fontSize: 13 }}>{fps.toFixed(0)} FPS</div>
        <div style={{ opacity: 0.8 }}>Frame: {frameTimeMs.toFixed(1)}ms</div>
        <div style={{ opacity: 0.8 }}>
          Render: {internalWidth}×{internalHeight}
          {dynamicScale < 1 && ` (${Math.round(dynamicScale * 100)}%)`}
        </div>
        <div style={{ opacity: 0.8 }}>Draw calls: {drawCalls}</div>
        <div style={{ opacity: 0.8 }}>Ping: {latencyMs === null ? '—' : `${latencyMs.toFixed(0)}ms`}</div>
      </div>
    </div>
  );
}
