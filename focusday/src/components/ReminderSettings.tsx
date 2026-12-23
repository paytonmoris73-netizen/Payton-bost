import { useState } from "react";
import { saveReminders, type Me } from "../api";

interface Props {
  me: Me;
  onSaved: () => void;
  onClose: () => void;
}

const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

/** "tomorrow" if today's chosen time has already passed on this device, else "today". */
function firstReminderDay(time: string): "today" | "tomorrow" {
  const [h, m] = time.split(":").map(Number);
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m ? "tomorrow" : "today";
}

export default function ReminderSettings({ me, onSaved, onClose }: Props) {
  const current = me.user!.reminders;
  const [enabled, setEnabled] = useState(current.enabled);
  const [time, setTime] = useState(current.time || "08:00");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const zone = browserZone();
  const noMail = me.mailEnabled === false;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !time) return;
    setBusy(true);
    setMsg(null);
    try {
      await saveReminders({ enabled, time, timezone: zone });
      onSaved();
      setMsg({
        text: enabled
          ? `Saved. Your first reminder arrives ${firstReminderDay(time)} at ${time}.`
          : "Saved. Reminders are off.",
        error: false,
      });
    } catch (err) {
      setMsg({ text: err instanceof Error ? err.message : "Couldn't save. Try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={save} aria-labelledby="rem-h">
      <h2 id="rem-h">Daily reminder</h2>
      <p className="muted">
        A friendly email at the time you choose, so planning your day becomes a habit. We skip it on days you've already
        planned.
      </p>
      {noMail && (
        <p className="error">Email isn't set up on this server yet, so reminders can't be sent.</p>
      )}

      <label className="switch">
        <input type="checkbox" role="switch" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} disabled={noMail} />
        <span>Email me a daily reminder</span>
      </label>

      <label className="field spaced">
        <span>Time</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required disabled={!enabled || noMail} />
      </label>
      <p className="muted small">Sent in your time zone ({zone.replace(/_/g, " ")}).</p>

      {msg && (
        <p className={msg.error ? "error" : "ok-msg"} role="status">
          {msg.text}
        </p>
      )}
      <div className="row actions">
        <button className="primary" disabled={busy || noMail}>
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </form>
  );
}
