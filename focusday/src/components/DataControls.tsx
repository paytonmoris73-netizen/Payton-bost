import { useState } from "react";
import { deleteAccount } from "../api";

interface Props {
  onDeleted: () => void;
  /** Saves any not-yet-synced changes so the download reflects what's on screen. */
  beforeExport: () => Promise<void>;
}

export default function DataControls({ onDeleted, beforeExport }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="data-h">
      <h2 id="data-h">Your data</h2>
      <p className="muted">
        You're in control. See our{" "}
        <a href="/privacy" target="_blank" rel="noopener noreferrer">
          Privacy Policy
        </a>{" "}
        and{" "}
        <a href="/terms" target="_blank" rel="noopener noreferrer">
          Terms
        </a>
        .
      </p>

      <a
        className="btn-like"
        href="/api/account/export"
        download
        onClick={async (e) => {
          e.preventDefault();
          await beforeExport(); // make sure the latest edits are saved first
          window.location.assign("/api/account/export");
        }}
      >
        Download my data
      </a>

      {!confirming ? (
        <button type="button" className="danger-link" onClick={() => setConfirming(true)}>
          Delete my account…
        </button>
      ) : (
        <form onSubmit={remove} className="delete-box">
          <p>
            <strong>This permanently deletes your account, plans and streak.</strong> An active Pro subscription is cancelled
            immediately. This can't be undone.
          </p>
          <label className="field">
            <span>Enter your password to confirm</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="row actions">
            <button className="danger" disabled={busy || !password}>
              {busy ? "Deleting…" : "Delete everything"}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirming(false);
                setPassword("");
                setError(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
