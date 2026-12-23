import { useState } from "react";
import { startCheckout } from "../api";

interface Props {
  message: string;
  enabled: boolean;
  price: string | null;
  onClose?: () => void;
}

export default function Paywall({ message, enabled, price, onClose }: Props) {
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
        <li>Plan as many days as you need (up to 20 a day)</li>
        <li>Unlimited “I'm stuck” help</li>
        <li>Everything syncs across your devices</li>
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
