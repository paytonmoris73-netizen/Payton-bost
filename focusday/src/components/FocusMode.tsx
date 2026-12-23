import { useEffect, useState } from "react";
import type { Task } from "../../shared/types";
import { ApiError, requestUnstick } from "../api";

interface Props {
  task: Task;
  index: number;
  total: number;
  onDone: () => void;
  onSkip: () => void;
  onSteps: (steps: string[]) => void;
  onExit: () => void;
  canUpgrade: boolean;
  onUpgrade: () => void;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Timer state lives outside React so it survives leaving a task and coming back.
 * A running timer stores the wall-clock moment it ends (`endsAt`); a paused one stores the seconds left.
 * The display is always computed from the clock, never by counting ticks, so a locked phone or a
 * backgrounded tab (where browsers throttle timers) can't make it drift.
 */
interface Clock {
  endsAt: number | null;
  left: number;
}
const clocks = new Map<string, Clock>();

const remaining = (c: Clock, now: number) => (c.endsAt === null ? c.left : Math.max(0, Math.ceil((c.endsAt - now) / 1000)));

export default function FocusMode({ task, index, total, onDone, onSkip, onSteps, onExit, canUpgrade, onUpgrade }: Props) {
  const full = task.minutes * 60;
  const [, redraw] = useState(0);
  const [stuckBusy, setStuckBusy] = useState(false);
  const [stuckErr, setStuckErr] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  const clock = clocks.get(task.id) ?? { endsAt: null, left: full };
  const left = remaining(clock, Date.now());
  const running = clock.endsAt !== null && left > 0;

  useEffect(() => {
    setChecked({});
    setStuckErr(null);
    setLimitHit(false);
  }, [task.id]);

  // Re-read the clock about 4x a second and whenever the tab becomes visible again.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => redraw((n) => n + 1), 250);
    const onVisible = () => redraw((n) => n + 1);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [running, task.id]);

  // Once time is up, freeze it at zero.
  useEffect(() => {
    if (clock.endsAt !== null && left === 0) {
      clocks.set(task.id, { endsAt: null, left: 0 });
      redraw((n) => n + 1);
    }
  });

  function toggle() {
    const now = Date.now();
    const c = clocks.get(task.id) ?? { endsAt: null, left: full };
    if (c.endsAt === null) clocks.set(task.id, { endsAt: now + c.left * 1000, left: c.left });
    else clocks.set(task.id, { endsAt: null, left: remaining(c, now) });
    redraw((n) => n + 1);
  }

  function finish(cb: () => void) {
    clocks.delete(task.id);
    cb();
  }

  async function stuck() {
    setStuckBusy(true);
    setStuckErr(null);
    try {
      onSteps(await requestUnstick({ title: task.title, firstStep: task.firstStep }));
    } catch (e) {
      setLimitHit(e instanceof ApiError && e.upgrade);
      setStuckErr(e instanceof Error ? e.message : "Couldn't break that down.");
    } finally {
      setStuckBusy(false);
    }
  }

  const pct = 100 - (left / full) * 100;

  return (
    <div className="card focus">
      <div className="focus-top">
        <button className="link" onClick={onExit}>
          ← Back to plan
        </button>
        <span className="muted">
          Task {index + 1} of {total}
        </span>
      </div>

      <h2 className="focus-title">{task.title}</h2>

      <div className="first-step">
        <span className="label">Just start with this</span>
        <p>{task.firstStep}</p>
      </div>

      <div className="timer" role="timer" aria-label="Time left">
        <svg viewBox="0 0 120 120">
          <circle className="ring-bg" cx="60" cy="60" r="52" />
          <circle
            className={`ring-fg ${pct === 0 ? "empty" : ""}`}
            cx="60"
            cy="60"
            r="52"
            strokeDasharray={`${(pct / 100) * 326.7} 326.7`}
          />
        </svg>
        <span className="timer-text">{left === 0 ? "Time's up" : fmt(left)}</span>
        <span className="timer-sub">{left === 0 ? "Nice work" : `${task.minutes} min block`}</span>
      </div>

      <div className="row actions">
        <button className="primary" onClick={toggle} disabled={left === 0}>
          {running ? "Pause" : left === full && !running ? "Start timer" : "Resume"}
        </button>
        <button className="success" onClick={() => finish(onDone)}>
          ✓ Done
        </button>
      </div>
      <div className="row actions">
        <button onClick={stuck} disabled={stuckBusy}>
          {stuckBusy ? "Thinking…" : "I'm stuck"}
        </button>
        <button onClick={() => finish(onSkip)}>Not now</button>
      </div>

      {stuckErr && <p className="error">{stuckErr}</p>}
      {limitHit && canUpgrade && (
        <button className="primary" onClick={onUpgrade}>
          See Pro
        </button>
      )}
      {task.steps && (
        <ul className="steps">
          {task.steps.map((s, i) => (
            <li key={i}>
              <label>
                <input
                  type="checkbox"
                  checked={!!checked[i]}
                  onChange={(e) => setChecked({ ...checked, [i]: e.target.checked })}
                />
                <span className={checked[i] ? "struck" : ""}>{s}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
