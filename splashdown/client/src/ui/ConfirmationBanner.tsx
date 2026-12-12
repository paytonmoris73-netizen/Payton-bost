import { useEffect, useState } from 'react';
import { useSettingsStore } from '../state/settingsStore';

/**
 * Always mounted (independent of the Settings screen being open) so an
 * applied display/graphics change still gets its confirm-or-auto-revert
 * window even if the player immediately backs out of Settings.
 */
export function ConfirmationBanner() {
  const pendingConfirmation = useSettingsStore((s) => s.pendingConfirmation);
  const confirmKeep = useSettingsStore((s) => s.confirmKeep);
  const revertNow = useSettingsStore((s) => s.revertNow);
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    if (!pendingConfirmation) return;
    const tick = () => {
      const left = pendingConfirmation.deadline - performance.now();
      if (left <= 0) {
        revertNow();
        return;
      }
      setRemainingMs(left);
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [pendingConfirmation, revertNow]);

  if (!pendingConfirmation) return null;

  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));

  return (
    <div
      className="sd-confirm-banner sd-fade-in"
      style={{ position: 'absolute', top: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 20, pointerEvents: 'auto' }}
    >
      <div className="sd-glass-panel" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Keep these display settings?</div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Reverting automatically in {seconds}s</div>
        </div>
        <button className="sd-glass-btn secondary" style={{ padding: '6px 14px' }} onClick={revertNow}>
          Revert
        </button>
        <button className="sd-glass-btn" style={{ padding: '6px 14px' }} onClick={confirmKeep}>
          Keep
        </button>
      </div>
    </div>
  );
}
