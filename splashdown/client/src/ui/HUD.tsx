import { useEffect, useState } from 'react';
import { WEAPON_DATA, RARITY_THEME } from '@splashdown/shared';
import { usePlayerStore } from '../state/playerStore';
import { useWeaponRuntimeStore } from '../state/weaponRuntimeStore';
import { useUiStore } from '../state/uiStore';

export function HUD() {
  const health = usePlayerStore((s) => s.health);
  const equippedWeapon = usePlayerStore((s) => s.equippedWeapon);
  const runtime = useWeaponRuntimeStore((s) => s.runtimes[equippedWeapon]);
  const connected = useUiStore((s) => s.connected);
  const statusMessage = useUiStore((s) => s.statusMessage);
  const screen = useUiStore((s) => s.screen);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const check = () => setLocked(document.pointerLockElement !== null);
    document.addEventListener('pointerlockchange', check);
    check();
    return () => document.removeEventListener('pointerlockchange', check);
  }, []);

  const def = WEAPON_DATA[equippedWeapon];
  const theme = RARITY_THEME[def.rarity];
  const ammo = runtime?.ammo ?? def.stats.ammoCapacity;
  const reloading = runtime?.reloading ?? false;
  const charge = runtime?.charge ?? 0;
  const isCharge = def.fireMode === 'charge' || def.fireMode === 'overdrive';

  if (screen !== 'hud') return null;

  return (
    <div className="sd-hud" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {/* Crosshair */}
      <div
        className="sd-crosshair"
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: 14,
          height: 14,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div style={{ position: 'absolute', top: '50%', left: 0, width: '100%', height: 2, background: 'rgba(234,246,255,0.85)', transform: 'translateY(-50%)', boxShadow: '0 0 4px rgba(0,0,0,0.6)' }} />
        <div style={{ position: 'absolute', left: '50%', top: 0, height: '100%', width: 2, background: 'rgba(234,246,255,0.85)', transform: 'translateX(-50%)', boxShadow: '0 0 4px rgba(0,0,0,0.6)' }} />
      </div>

      {/* Charge meter */}
      {isCharge && charge > 0 && (
        <div style={{ position: 'absolute', top: '58%', left: '50%', transform: 'translateX(-50%)', width: 90, height: 6, borderRadius: 4, background: 'rgba(10,20,35,0.5)', overflow: 'hidden' }}>
          <div style={{ width: `${charge * 100}%`, height: '100%', background: def.visuals.accentColor, transition: 'width 0.05s linear' }} />
        </div>
      )}

      {/* Bottom-left: health */}
      <div style={{ position: 'absolute', left: 24, bottom: 24, width: 220 }}>
        <div className="sd-glass-panel" style={{ padding: '10px 16px' }}>
          <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 4, letterSpacing: '0.08em' }}>HEALTH</div>
          <div style={{ height: 10, borderRadius: 6, background: 'rgba(10,20,35,0.5)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.max(0, health)}%`,
                height: '100%',
                background: health > 35 ? 'linear-gradient(90deg,#4fe3ff,#7fffd8)' : 'linear-gradient(90deg,#ff6f6f,#ffb24f)',
                transition: 'width 0.2s ease',
              }}
            />
          </div>
        </div>
      </div>

      {/* Bottom-right: ammo + weapon */}
      <div style={{ position: 'absolute', right: 24, bottom: 24, width: 230 }}>
        <div className="sd-glass-panel" style={{ padding: '10px 16px', borderColor: theme.color }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: theme.color }}>{def.name}</span>
            <span style={{ fontSize: 22, fontWeight: 800 }}>
              {reloading ? <span className="sd-pulse" style={{ fontSize: 13, color: '#9fe9ff' }}>RELOADING…</span> : `${ammo}/${def.stats.ammoCapacity}`}
            </span>
          </div>
        </div>
      </div>

      {/* Top-left hotkey hint */}
      <div style={{ position: 'absolute', left: 24, top: 20, fontSize: 12, opacity: 0.65 }}>
        <span>TAB — Inventory &nbsp;•&nbsp; R — Reload &nbsp;•&nbsp; F — Inspect &nbsp;•&nbsp; 1–0 — Switch &nbsp;•&nbsp; ESC — Settings</span>
      </div>

      {/* Connection indicator */}
      <div style={{ position: 'absolute', right: 24, top: 20, fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: connected ? '#4ade80' : '#f87171', display: 'inline-block' }} />
        {connected ? 'Connected' : 'Connecting…'}
      </div>

      {/* Status toast */}
      {statusMessage && (
        <div
          className="sd-fade-in"
          style={{ position: 'absolute', top: 80, left: '50%', transform: 'translateX(-50%)' }}
        >
          <div className="sd-glass-panel" style={{ padding: '8px 20px', fontSize: 14, fontWeight: 600 }}>
            {statusMessage}
          </div>
        </div>
      )}

      {/* Click-to-play overlay */}
      {!locked && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(3,8,16,0.35)',
            pointerEvents: 'none',
          }}
        >
          <div className="sd-glass-panel" style={{ padding: '18px 32px', textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Click to play</div>
            <div style={{ fontSize: 13, opacity: 0.75 }}>Mouse look · WASD move · Shift sprint · Space jump · Click fire</div>
          </div>
        </div>
      )}
    </div>
  );
}
