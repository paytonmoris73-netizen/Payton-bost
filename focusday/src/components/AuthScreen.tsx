import { useState } from "react";
import { forgotPassword, login, signup } from "../api";

type Mode = "signup" | "login" | "forgot";

export default function AuthScreen({ onDone, initialMode = "signup" }: { onDone: () => void; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function go(next: Mode) {
    setMode(next);
    setError(null);
    setSent(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "forgot") {
        await forgotPassword(email);
        setSent(true);
      } else {
        await (mode === "signup" ? signup : login)(email, password);
        onDone();
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
    setBusy(false);
  }

  if (mode === "forgot" && sent) {
    return (
      <div className="card" role="status">
        <h2>Check your email</h2>
        <p className="muted">
          If there's an account for <strong>{email.trim()}</strong>, we've sent a link to reset your password. It works
          once and expires in an hour. Check your spam folder if you don't see it.
        </p>
        <button className="primary big" onClick={() => go("login")}>
          Back to sign in
        </button>
      </div>
    );
  }

  const signingUp = mode === "signup";

  return (
    <form className="card" onSubmit={submit}>
      <h2>{mode === "signup" ? "Create your free account" : mode === "login" ? "Welcome back" : "Reset your password"}</h2>
      <p className="muted">
        {mode === "signup"
          ? "Your plan and streak stay saved and sync across your devices."
          : mode === "login"
            ? "Sign in to pick up where you left off."
            : "Enter your email and we'll send you a link to choose a new password."}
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
      {mode !== "forgot" && (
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
      )}
      {mode === "login" && (
        <p className="small forgot">
          <button type="button" className="link inline" onClick={() => go("forgot")}>
            Forgot password?
          </button>
        </p>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="primary big" disabled={busy}>
        {busy ? "One moment…" : mode === "signup" ? "Create account" : mode === "login" ? "Sign in" : "Send reset link"}
      </button>

      {signingUp && (
        <p className="muted small center">
          By creating an account you agree to our{" "}
          <a href="/terms" target="_blank" rel="noopener noreferrer">
            Terms
          </a>{" "}
          and{" "}
          <a href="/privacy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </a>
          .
        </p>
      )}

      <p className="muted small center">
        {mode === "signup" ? "Already have an account? " : mode === "login" ? "New here? " : "Remembered it? "}
        <button type="button" className="link inline" onClick={() => go(mode === "signup" ? "login" : mode === "login" ? "signup" : "login")}>
          {mode === "signup" ? "Sign in" : mode === "login" ? "Create an account" : "Back to sign in"}
        </button>
      </p>
    </form>
  );
}
