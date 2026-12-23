import { useEffect, useRef, useState } from "react";
import { resendVerification, verifyEmail } from "../api";

interface Props {
  token: string;
  /** True when this browser is signed in, so we can offer to send a fresh link. */
  canResend: boolean;
  onDone: () => void;
}

export default function VerifyScreen({ token, canResend, onDone }: Props) {
  const [state, setState] = useState<"checking" | "ok" | "fail">("checking");
  const [message, setMessage] = useState("");
  const [resent, setResent] = useState<string | null>(null);
  const started = useRef(false); // the link is single-use: never submit it twice (StrictMode runs effects twice)

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    verifyEmail(token)
      .then(() => setState("ok"))
      .catch((e) => {
        setMessage(e instanceof Error ? e.message : "Something went wrong.");
        setState("fail");
      });
  }, [token]);

  async function resend() {
    setResent(null);
    try {
      await resendVerification();
      setResent("Sent! Check your inbox (and spam folder).");
    } catch (e) {
      setResent(e instanceof Error ? e.message : "Couldn't send. Try again in a minute.");
    }
  }

  return (
    <div className="card" role="status">
      {state === "checking" && <h2>Confirming your email…</h2>}
      {state === "ok" && (
        <>
          <h2>Email confirmed ✓</h2>
          <p className="muted">You're all set. Let's plan your day.</p>
          <button className="primary big" onClick={onDone}>
            Continue
          </button>
        </>
      )}
      {state === "fail" && (
        <>
          <h2>That link didn't work</h2>
          <p className="error">{message}</p>
          {canResend ? (
            <button className="primary big" onClick={resend}>
              Send me a new link
            </button>
          ) : (
            <p className="muted">Sign in and we can send you a fresh one.</p>
          )}
          {resent && <p className="muted small center">{resent}</p>}
          <button className="link" onClick={onDone}>
            Continue to FocusDay
          </button>
        </>
      )}
    </div>
  );
}
