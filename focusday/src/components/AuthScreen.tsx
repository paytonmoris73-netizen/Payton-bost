import { useState } from "react";
import { login, signup } from "../api";

export default function AuthScreen({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await (mode === "signup" ? signup : login)(email, password);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const signingUp = mode === "signup";

  return (
    <form className="card" onSubmit={submit}>
      <h2>{signingUp ? "Create your free account" : "Welcome back"}</h2>
      <p className="muted">
        {signingUp
          ? "Your plan and streak stay saved and sync across your devices."
          : "Sign in to pick up where you left off."}
      </p>

      <label className="field spaced">
        <span>Email</span>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
      </label>
      <label className="field spaced">
        <span>Password {signingUp && <em>(at least 8 characters)</em>}</span>
        <input
          type="password"
          autoComplete={signingUp ? "new-password" : "current-password"}
          required
          minLength={signingUp ? 8 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="primary big" disabled={busy}>
        {busy ? "One moment…" : signingUp ? "Create account" : "Sign in"}
      </button>

      <p className="muted small center">
        {signingUp ? "Already have an account? " : "New here? "}
        <button
          type="button"
          className="link inline"
          onClick={() => {
            setMode(signingUp ? "login" : "signup");
            setError(null);
          }}
        >
          {signingUp ? "Sign in" : "Create an account"}
        </button>
      </p>
    </form>
  );
}
