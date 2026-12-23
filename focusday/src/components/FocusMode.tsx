import { useEffect, useRef, useState } from "react";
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

export default function FocusMode({ task, index, total, onDone, onSkip, onSteps, onExit, canUpgrade, onUpgrade }: Props) {
  const [left, setLeft] = useState(task.minutes * 60);
  const [running, setRunning] = useState(false);
  const [stuckBusy, setStuckBusy] = useState(false);
  const [stuckErr, setStuckErr] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const tick = useRef<number | undefined>(undefined);

  // Reset the timer whenever the task changes.
  useEffect(() => {
    setLeft(task.minutes * 60);
    setRunning(false);
    setChecked({});
    setStuckErr(null);
    setLimitHit(false);
  }, [task.id, task.minutes]);

  useEffect(() => {
    if (!running) return;
    tick.current = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => window.clearInterval(tick.current);
  }, [running]);

  useEffect(() => {
    if (left === 0 && running) setRunning(false);
  }, [left, running]);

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

  const pct = 100 - (left / (task.minutes * 60)) * 100;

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
        <button className="primary" onClick={() => setRunning((r) => !r)} disabled={left === 0}>
          {running ? "Pause" : left === task.minutes * 60 ? "Start timer" : "Resume"}
        </button>
        <button className="success" onClick={onDone}>
          ✓ Done
        </button>
      </div>
      <div className="row actions">
        <button onClick={stuck} disabled={stuckBusy}>
          {stuckBusy ? "Thinking…" : "I'm stuck"}
        </button>
        <button onClick={onSkip}>Not now</button>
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
