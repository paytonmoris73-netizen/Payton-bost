import { useState, type FormEvent } from "react";
import { BRAND } from "../brand";
import { sendPasswordReset, signInWithEmail, signInWithGoogle, signUpWithEmail } from "../data/supabase/client";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { Glass } from "../ui/Glass";
import { Logo } from "../ui/Logo";

type Mode = "signIn" | "signUp";

/** Full-screen sign-in shown only when Supabase is configured and nobody is signed in. */
export function SignIn() {
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const run = async (fn: () => Promise<{ error: { message: string } | null; sessionMissing?: boolean }>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await fn();
      if (r.error) setError(r.error.message);
      else if (r.sessionMissing) setNotice("Check your email for a link to confirm your account, then sign in.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "signUp" && password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    void run(async () => {
      if (mode === "signIn") return signInWithEmail(email.trim(), password);
      const r = await signUpWithEmail(email.trim(), password);
      return { error: r.error, sessionMissing: !r.error && !r.data.session };
    });
  };

  const reset = () => {
    if (!email.trim()) {
      setError("Enter your email above first, then choose “Forgot password”.");
      return;
    }
    void run(async () => {
      const r = await sendPasswordReset(email.trim());
      if (!r.error) setNotice("If that email has an account, a reset link is on its way.");
      return { error: r.error };
    });
  };

  return (
    <main className="auth-screen">
      <Glass tone="strong" className="auth-card" aria-labelledby="auth-h">
        <div className="auth-brand"><Logo /><span>{BRAND.name}</span></div>
        <h1 className="page-title" id="auth-h">{mode === "signIn" ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-sub">{BRAND.tagline}</p>

        <Button variant="glass" onClick={() => void run(async () => signInWithGoogle())} disabled={busy}>Continue with Google</Button>
        <div className="auth-or" aria-hidden="true"><span>or</span></div>

        <form onSubmit={submit} className="auth-form">
          <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField
            label="Password"
            type="password"
            autoComplete={mode === "signIn" ? "current-password" : "new-password"}
            required
            minLength={mode === "signUp" ? 8 : undefined}
            hint={mode === "signUp" ? "At least 8 characters." : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="field-error" role="alert">{error}</p>}
          {notice && <p className="auth-notice" role="status">{notice}</p>}
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "One moment…" : mode === "signIn" ? "Sign in" : "Create account"}</Button>
        </form>

        <div className="auth-links">
          <button type="button" className="link-btn" onClick={() => { setMode(mode === "signIn" ? "signUp" : "signIn"); setError(null); setNotice(null); }}>
            {mode === "signIn" ? "New here? Create an account" : "Have an account? Sign in"}
          </button>
          {mode === "signIn" && <button type="button" className="link-btn" onClick={reset} disabled={busy}>Forgot password</button>}
        </div>
      </Glass>
    </main>
  );
}
