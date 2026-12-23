import { useState } from "react";
import { resetPassword } from "../api";

interface Props {
  token: string;
  onDone: () => void;
  onRequestNew: () => void;
}

export default function ResetScreen({ token, onDone, onRequestNew }: Props) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dead, setDead] = useState(false); // link is invalid/expired

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await resetPassword(token, password);
      onDone();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setError(msg);
      setDead(/invalid or has expired/.test(msg));
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Choose a new password</h2>
      <p className="muted">You'll be signed in on this device and signed out everywhere else.</p>

      {!dead && (
        <label className="field spaced">
          <span>
            New password <em>(at least 8 characters)</em>
          </span>
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
        </label>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {dead ? (
        <button type="button" className="primary big" onClick={onRequestNew}>
          Request a new link
        </button>
      ) : (
        <button className="primary big" disabled={busy}>
          {busy ? "One moment…" : "Save new password"}
        </button>
      )}
    </form>
  );
}
