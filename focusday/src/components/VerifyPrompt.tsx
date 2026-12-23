import { useState } from "react";
import { resendVerification } from "../api";

export default function VerifyPrompt({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  async function resend() {
    setBusy(true);
    setMsg(null);
    try {
      await resendVerification();
      setMsg({ text: "Sent! Check your inbox (and spam folder).", error: false });
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "Couldn't send. Try again in a minute.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card" role="region" aria-label="Confirm your email">
      <span className="badge">One quick step</span>
      <h2>Confirm your email</h2>
      <p className="muted">
        We sent a link to <strong>{email}</strong>. Open it and you can start planning. This page unlocks by itself
        once you've confirmed.
      </p>
      <button className="primary big" onClick={resend} disabled={busy}>
        {busy ? "Sending…" : "Resend the email"}
      </button>
      {msg && (
        <p className={msg.error ? "error" : "muted small center"} role="status">
          {msg.text}
        </p>
      )}
      <p className="muted small center">Wrong address? Sign out (above) and create the account again.</p>
    </div>
  );
}
