import { useEffect, useRef, useState } from "react";
import { unsubscribeReminders } from "../api";

export default function UnsubscribeScreen({ token, onDone }: { token: string; onDone: () => void }) {
  const [state, setState] = useState<"working" | "ok" | "fail">("working");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    unsubscribeReminders(token)
      .then(() => setState("ok"))
      .catch(() => setState("fail"));
  }, [token]);

  return (
    <div className="card" role="status">
      {state === "working" && <h2>Turning off reminders…</h2>}
      {state === "ok" && (
        <>
          <h2>You're unsubscribed</h2>
          <p className="muted">We won't send you daily reminders anymore. You can turn them back on any time in the app.</p>
        </>
      )}
      {state === "fail" && (
        <>
          <h2>That link didn't work</h2>
          <p className="muted">Sign in and open Reminders to switch them off from there.</p>
        </>
      )}
      {state !== "working" && (
        <button className="primary big" onClick={onDone}>
          Continue to FocusDay
        </button>
      )}
    </div>
  );
}
