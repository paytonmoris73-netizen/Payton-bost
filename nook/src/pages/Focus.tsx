import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { notify } from "../components/Toast";

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

export default function Focus() {
  const nav = useNavigate();
  const logStudySession = useStore((s) => s.logStudySession);
  const addNote = useStore((s) => s.addNote);
  const [task, setTask] = useState("");
  const [started, setStarted] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS);
  const [paused, setPaused] = useState(false);
  const [reflecting, setReflecting] = useState(false);
  const [reflection, setReflection] = useState("");
  const total = onBreak ? BREAK_SECONDS : FOCUS_SECONDS;
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!started || paused || reflecting) return;
    tickRef.current = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (!onBreak) {
            logStudySession({ subjectId: null, topic: task || "Focus session", minutes: 25, kind: "focus" });
            setReflecting(true);
            return 0;
          }
          setOnBreak(false);
          return FOCUS_SECONDS;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [started, paused, reflecting, onBreak, task, logStudySession]);

  function endSession() {
    if (started && !onBreak && secondsLeft < FOCUS_SECONDS) {
      logStudySession({ subjectId: null, topic: task || "Focus session", minutes: Math.round((FOCUS_SECONDS - secondsLeft) / 60), kind: "focus" });
    }
    setStarted(false);
    setSecondsLeft(FOCUS_SECONDS);
    setOnBreak(false);
    setPaused(false);
  }

  function saveReflection() {
    if (reflection.trim()) {
      addNote({ title: `Focus session — ${task || "Study"}`, subjectId: null, body: reflection.trim() });
      notify("Saved to Notes.", "success");
    }
    setReflecting(false);
    setOnBreak(true);
    setSecondsLeft(BREAK_SECONDS);
    setReflection("");
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const progress = 1 - secondsLeft / total;

  if (!started) {
    return (
      <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
        <h1 className="font-display text-2xl font-bold text-ink">Focus Mode</h1>
        <p className="text-sm text-ink-soft">A distraction-free 25-minute session, then a 5-minute break.</p>
        <input className="input" placeholder="What are you working on?" value={task} onChange={(e) => setTask(e.target.value)} />
        <button className="btn-primary py-4 text-base" onClick={() => { setStarted(true); setSecondsLeft(FOCUS_SECONDS); }}>
          <Icon name="play" size={18} /> Start 25:00 session
        </button>
      </div>
    );
  }

  if (reflecting) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-bg px-6 text-center">
        <Icon name="check" size={32} className="text-green" />
        <h1 className="font-display text-xl font-bold text-ink">Nice work.</h1>
        <p className="text-sm text-ink-soft">What did you learn this session?</p>
        <textarea className="textarea w-full max-w-sm" placeholder="Optional — jot down a quick takeaway…" value={reflection} onChange={(e) => setReflection(e.target.value)} />
        <button className="btn-primary w-full max-w-sm" onClick={saveReflection}>Continue to break</button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-bg px-6">
      <button className="absolute right-4 top-6 icon-btn" onClick={() => nav(-1)} aria-label="Minimize">
        <Icon name="chevron-down" size={18} />
      </button>
      <p className="text-sm font-semibold uppercase tracking-wide text-ink-faint">{onBreak ? "Break" : task || "Focus session"}</p>
      <div className="relative grid h-64 w-64 place-items-center">
        <svg width={256} height={256} className="ring-progress absolute inset-0">
          <circle cx={128} cy={128} r={118} fill="none" stroke="rgb(var(--surface-2))" strokeWidth={10} />
          <circle
            cx={128}
            cy={128}
            r={118}
            fill="none"
            stroke={onBreak ? "rgb(var(--green))" : "rgb(var(--accent))"}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 118}
            strokeDashoffset={2 * Math.PI * 118 * (1 - progress)}
            style={{ transition: "stroke-dashoffset 1s linear" }}
          />
        </svg>
        <span className="font-display text-5xl font-bold text-ink">{mm}:{ss}</span>
      </div>
      <div className="flex gap-3">
        <button className="btn-secondary" onClick={() => setPaused((p) => !p)}>
          <Icon name={paused ? "play" : "pause"} size={16} /> {paused ? "Resume" : "Pause"}
        </button>
        <button className="btn-secondary" onClick={endSession}>End session</button>
      </div>
    </div>
  );
}
