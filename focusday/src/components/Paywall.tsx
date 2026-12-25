import { useState } from "react";
import { startCheckout } from "../api";

interface Props {
  message: string;
  enabled: boolean;
  price: string | null;
  /** Pro's daily limits from the server (`/api/me` tiers), so this copy can't drift from what's enforced. */
  proLimits?: { plan: number; unstick: number };
  onClose?: () => void;
}

export default function Paywall({ message, enabled, price, proLimits, onClose }: Props) {
  const plans = proLimits?.plan ?? 20;
  const unstick = proLimits?.unstick ?? 100;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upgrade() {
    setBusy(true);
    setError(null);
    try {
      window.location.href = await startCheckout();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start checkout.");
      setBusy(false);
    }
  }

  return (
    <div className="card paywall" role="region" aria-label="Upgrade to Pro">
      <span className="badge">FocusDay Pro</span>
      <h2>{message}</h2>
      <ul className="perks">
        <li>Up to {plans} AI plans a day</li>
        <li>Up to {unstick} “I'm stuck” helps a day</li>
        <li>Everything in Free, including sync across your devices</li>
      </ul>
      {enabled ? (
        <button className="primary big" onClick={upgrade} disabled={busy}>
          {busy ? "Opening checkout…" : price ? `Upgrade for ${price}` : "Upgrade to Pro"}
        </button>
      ) : (
        <p className="muted">Pro isn't available just yet. Your free plan resets tomorrow.</p>
      )}
      {error && <p className="error">{error}</p>}
      {onClose && (
        <button className="link" onClick={onClose}>
          Maybe later
        </button>
      )}
    </div>
  );
}
