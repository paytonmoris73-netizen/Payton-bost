import type { ReactNode } from 'react';
import { useUiStore } from '../state/uiStore';
import {
  useSettingsStore,
  ASPECT_PRESETS,
  RESOLUTION_CHOICES,
  QUALITY_PRESET_VALUES,
  type AspectPreset,
  type QualityPreset,
  type FpsLimit,
  type ShadowQuality,
  type EffectQuality,
} from '../state/settingsStore';
import { useMapStore } from '../state/mapStore';
import { MAP_REGISTRY } from '../engine/maps/registry';

const ASPECT_OPTIONS: { key: AspectPreset; label: string }[] = [
  { key: 'native', label: 'Native 16:9' },
  { key: '16_10', label: '16:10' },
  { key: '4_3_stretched', label: '4:3 Stretched' },
  { key: '5_4_stretched', label: '5:4 Stretched' },
  { key: '3_2', label: '3:2 Stretched' },
  { key: 'custom', label: 'Custom' },
];

const FPS_OPTIONS: FpsLimit[] = [30, 60, 90, 120, 144, 165, 240, 'unlimited'];
const QUALITY_OPTIONS: QualityPreset[] = ['performance', 'balanced', 'high', 'ultra', 'custom'];
const SHADOW_OPTIONS: ShadowQuality[] = ['off', 'low', 'medium', 'high'];
const EFFECT_OPTIONS: EffectQuality[] = ['low', 'medium', 'high'];

function Toggle({ on, onClick, disabled }: { on: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={`sd-toggle${on ? ' on' : ''}`} onClick={onClick} disabled={disabled}>
      <span className="knob" />
    </button>
  );
}

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  labels,
  disabled,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  labels?: Partial<Record<T, string>>;
  disabled?: boolean;
}) {
  return (
    <div className="sd-segmented">
      {options.map((opt) => (
        <button
          key={String(opt)}
          type="button"
          className={value === opt ? 'active' : ''}
          disabled={disabled}
          onClick={() => onChange(opt)}
        >
          {labels?.[opt] ?? String(opt)}
        </button>
      ))}
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="sd-settings-row">
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
        {hint && <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2, maxWidth: 360 }}>{hint}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

export function SettingsScreen() {
  const screen = useUiStore((s) => s.screen);
  const pending = useSettingsStore((s) => s.pending);
  const applied = useSettingsStore((s) => s.applied);
  const setPendingDisplay = useSettingsStore((s) => s.setPendingDisplay);
  const setPendingGraphics = useSettingsStore((s) => s.setPendingGraphics);
  const setPendingQualityPreset = useSettingsStore((s) => s.setPendingQualityPreset);
  const resetPendingToApplied = useSettingsStore((s) => s.resetPendingToApplied);
  const apply = useSettingsStore((s) => s.apply);
  const selectedMapId = useMapStore((s) => s.selectedMapId);
  const selectMap = useMapStore((s) => s.selectMap);

  if (screen !== 'settings') return null;

  const { display, graphics } = pending;
  const hasChanges = JSON.stringify(pending) !== JSON.stringify(applied);
  const isCustomQuality = graphics.quality === 'custom';

  return (
    <div
      className="sd-inventory sd-fade-in"
      style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(circle at 50% 0%, rgba(20,60,110,0.55), rgba(2,6,14,0.92))',
        display: 'flex',
        flexDirection: 'column',
        padding: 28,
        gap: 18,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '0.04em' }}>DISPLAY &amp; PERFORMANCE</div>
          <div style={{ fontSize: 13, opacity: 0.7 }}>Changes apply live with a 15s confirmation window, then auto-revert if unconfirmed.</div>
        </div>
        <button className="sd-glass-btn secondary" onClick={() => useUiStore.getState().closeSettings()}>
          Close (Esc)
        </button>
      </div>

      <div className="sd-glass-panel sd-scrollbar" style={{ flex: 1, padding: '8px 24px', overflowY: 'auto' }}>
        <div className="sd-settings-section-title">MAP</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10, padding: '4px 0 14px' }}>
          {MAP_REGISTRY.map((m) => {
            const isAvailable = m.status === 'available' && !!m.component;
            const isSelected = selectedMapId === m.id;
            return (
              <div
                key={m.id}
                style={{
                  border: `1px solid ${isSelected ? m.accentColor : 'rgba(255,255,255,0.12)'}`,
                  borderRadius: 10,
                  padding: '10px 12px',
                  background: isSelected ? `${m.accentColor}1a` : 'rgba(255,255,255,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  opacity: isAvailable ? 1 : 0.55,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{m.name}</span>
                  <span style={{ fontSize: 10, textTransform: 'uppercase', opacity: 0.6, letterSpacing: '0.04em' }}>{m.tagline}</span>
                </div>
                <div style={{ fontSize: 11, opacity: 0.65, lineHeight: 1.4 }}>{m.description}</div>
                <button
                  className="sd-glass-btn secondary"
                  style={{ marginTop: 4, alignSelf: 'flex-start', fontSize: 11, padding: '5px 12px' }}
                  disabled={!isAvailable || isSelected}
                  onClick={() => selectMap(m.id)}
                >
                  {isSelected ? 'Selected' : isAvailable ? 'Select' : 'Not yet built'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="sd-settings-section-title">ASPECT RATIO &amp; RESOLUTION</div>
        <Row label="Aspect ratio" hint="Stretched modes render internally at this aspect and stretch to fill your window, with no black bars — a real internal-resolution change, not a label.">
          <Segmented options={ASPECT_OPTIONS.map((o) => o.key)} value={display.aspectPreset} labels={Object.fromEntries(ASPECT_OPTIONS.map((o) => [o.key, o.label])) as Record<AspectPreset, string>} onChange={(key) => setPendingDisplay({ aspectPreset: key, stretched: key === 'native' ? false : key === 'custom' ? true : ASPECT_PRESETS[key].stretchedByDefault })} />
        </Row>

        {display.aspectPreset === 'custom' && (
          <Row label="Custom resolution" hint="Sets the custom aspect ratio used above. Quick picks, or type exact values.">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="sd-segmented">
                {RESOLUTION_CHOICES.map((r) => (
                  <button key={`${r.width}x${r.height}`} type="button" className={display.customWidth === r.width && display.customHeight === r.height ? 'active' : ''} onClick={() => setPendingDisplay({ customWidth: r.width, customHeight: r.height })}>
                    {r.width}×{r.height}
                  </button>
                ))}
              </div>
              <input className="sd-num-input" type="number" min={320} max={7680} value={display.customWidth} onChange={(e) => setPendingDisplay({ customWidth: Math.max(320, Number(e.target.value) || 320) })} />
              <span style={{ opacity: 0.5 }}>×</span>
              <input className="sd-num-input" type="number" min={240} max={4320} value={display.customHeight} onChange={(e) => setPendingDisplay({ customHeight: Math.max(240, Number(e.target.value) || 240) })} />
            </div>
          </Row>
        )}

        <Row label="Stretched (no black bars)" hint={display.aspectPreset === 'native' ? 'Native already matches your window — nothing to stretch.' : 'Off: this aspect is shown pillar/letterboxed at correct proportions instead.'}>
          <Toggle on={display.stretched} disabled={display.aspectPreset === 'native'} onClick={() => setPendingDisplay({ stretched: !display.stretched })} />
        </Row>

        <Row label="Render scale" hint="Multiplies the internal render resolution — below 100% trades sharpness for performance, above 100% supersamples.">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input className="sd-slider" type="range" min={0.5} max={1.5} step={0.05} value={display.renderScale} onChange={(e) => setPendingDisplay({ renderScale: Number(e.target.value) })} />
            <span style={{ fontSize: 12, width: 44, textAlign: 'right' }}>{Math.round(display.renderScale * 100)}%</span>
          </div>
        </Row>

        <div className="sd-settings-section-title">WINDOW &amp; FRAME RATE</div>
        <Row label="Fullscreen" hint="Real browser Fullscreen API. Exclusive fullscreen vs. borderless window isn't a distinction a web page can make — this is a true fullscreen toggle either way.">
          <Toggle on={display.fullscreen} onClick={() => setPendingDisplay({ fullscreen: !display.fullscreen })} />
        </Row>
        <Row label="FPS limit">
          <Segmented options={FPS_OPTIONS} value={display.fpsLimit} labels={{ unlimited: 'Unlimited' } as Record<FpsLimit, string>} onChange={(v) => setPendingDisplay({ fpsLimit: v })} />
        </Row>
        <Row label="VSync" hint="A web page can't control real OS/driver VSync. On uses requestAnimationFrame (synced to your browser's compositor); off presents on a fixed timer instead, which can tear but isn't display-rate limited.">
          <Toggle on={display.vsync} onClick={() => setPendingDisplay({ vsync: !display.vsync })} />
        </Row>

        <div className="sd-settings-section-title">GRAPHICS QUALITY</div>
        <Row label="Quality preset">
          <Segmented options={QUALITY_OPTIONS} value={graphics.quality} onChange={(p) => setPendingQualityPreset(p)} />
        </Row>

        {isCustomQuality && (
          <>
            <Row label="Shadow quality">
              <Segmented options={SHADOW_OPTIONS} value={graphics.shadowQuality} onChange={(v) => setPendingGraphics({ shadowQuality: v })} />
            </Row>
            <Row label="Water quality">
              <Segmented options={EFFECT_OPTIONS} value={graphics.waterQuality} onChange={(v) => setPendingGraphics({ waterQuality: v })} />
            </Row>
            <Row label="Particle quality">
              <Segmented options={EFFECT_OPTIONS} value={graphics.particleQuality} onChange={(v) => setPendingGraphics({ particleQuality: v })} />
            </Row>
            <Row label="View distance" hint="Fog / draw distance in meters.">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input className="sd-slider" type="range" min={30} max={180} step={5} value={graphics.viewDistance} onChange={(e) => setPendingGraphics({ viewDistance: Number(e.target.value) })} />
                <span style={{ fontSize: 12, width: 44, textAlign: 'right' }}>{graphics.viewDistance}m</span>
              </div>
            </Row>
            <Row label="Antialiasing" hint="Changes the WebGL context — switching this briefly reloads the 3D view.">
              <Toggle on={graphics.antialiasing} onClick={() => setPendingGraphics({ antialiasing: !graphics.antialiasing })} />
            </Row>
            <Row label="Dynamic resolution" hint="Automatically scales internal resolution down under heavy load, back up when the frame is cheap. Never changes your chosen aspect ratio.">
              <Toggle on={graphics.dynamicResolution} onClick={() => setPendingGraphics({ dynamicResolution: !graphics.dynamicResolution })} />
            </Row>
          </>
        )}
        {!isCustomQuality && (
          <div style={{ fontSize: 11, opacity: 0.55, padding: '6px 0 2px' }}>
            {`Shadows ${QUALITY_PRESET_VALUES[graphics.quality as Exclude<QualityPreset, 'custom'>].shadowQuality} · Water ${QUALITY_PRESET_VALUES[graphics.quality as Exclude<QualityPreset, 'custom'>].waterQuality} · Particles ${QUALITY_PRESET_VALUES[graphics.quality as Exclude<QualityPreset, 'custom'>].particleQuality} · View ${QUALITY_PRESET_VALUES[graphics.quality as Exclude<QualityPreset, 'custom'>].viewDistance}m — pick Custom to edit individually.`}
          </div>
        )}

        <div className="sd-settings-section-title">DIAGNOSTICS</div>
        <Row label="Performance monitor" hint="FPS, frame time and render resolution overlay.">
          <Toggle on={graphics.showPerfMonitor} onClick={() => setPendingGraphics({ showPerfMonitor: !graphics.showPerfMonitor })} />
        </Row>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button className="sd-glass-btn secondary" disabled={!hasChanges} onClick={resetPendingToApplied}>
          Discard changes
        </button>
        <button className="sd-glass-btn" disabled={!hasChanges} onClick={() => apply(15000)}>
          Apply
        </button>
      </div>
    </div>
  );
}
