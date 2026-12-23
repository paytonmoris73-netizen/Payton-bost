import type { Plan } from "../../shared/types";

interface Props {
  plan: Plan;
  streak: number;
  onFocus: (id: string) => void;
  onToggle: (id: string) => void;
  onReset: () => void;
}

export default function PlanView({ plan, streak, onFocus, onToggle, onReset }: Props) {
  const done = plan.tasks.filter((t) => t.done).length;
  const next = plan.tasks.find((t) => !t.done && !t.skipped);
  const totalMin = plan.tasks.reduce((n, t) => n + t.minutes, 0);
  const pct = plan.tasks.length ? (done / plan.tasks.length) * 100 : 0;

  return (
    <div className="stack">
      <div className="card">
        {plan.demo && <p className="badge">Demo mode — add an API key for smarter plans</p>}
        <p className="summary">{plan.summary}</p>
        <div className="hero">
          <div className="ring" role="img" aria-label={`${done} of ${plan.tasks.length} done`}>
            <svg viewBox="0 0 44 44">
              <circle className="ring-bg" cx="22" cy="22" r="18" />
              <circle
                className={`ring-fg ${pct === 0 ? "empty" : ""}`}
                cx="22"
                cy="22"
                r="18"
                strokeDasharray={`${(pct / 100) * 113.1} 113.1`}
              />
            </svg>
            <span>
              {done}/{plan.tasks.length}
            </span>
          </div>
          <div>
            <p className="muted small">About {totalMin} min planned</p>
            {streak > 0 ? <p className="streak">🔥 {streak}-day streak</p> : <p className="muted small">Finish one task to start a streak</p>}
          </div>
        </div>
        {next ? (
          <button className="primary big" onClick={() => onFocus(next.id)}>
            Start: {next.title}
          </button>
        ) : (
          <p className="all-done">🎉 That's everything for today. Rest is part of the plan.</p>
        )}
      </div>

      <ul className="tasks">
        {plan.tasks.map((t, i) => (
          <li
            key={t.id}
            style={{ animationDelay: `${i * 50}ms` }}
            className={`task ${t.done ? "is-done" : ""} ${t.skipped ? "is-skipped" : ""} ${next?.id === t.id ? "is-next" : ""}`}
          >
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => onToggle(t.id)}
              aria-label={`Mark "${t.title}" ${t.done ? "not done" : "done"}`}
            />
            <button className="task-main" onClick={() => onFocus(t.id)}>
              {next?.id === t.id && <span className="up-next">Up next</span>}
              <span className="task-title">{t.title}</span>
              <span className="muted small">
                {t.minutes} min{t.skipped ? " · skipped" : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {plan.parked.length > 0 && (
        <details className="card parked">
          <summary>Parked for later ({plan.parked.length})</summary>
          <p className="muted small">Not today — and that's okay. These are safe here.</p>
          <ul>
            {plan.parked.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </details>
      )}

      <p className="tip">💡 {plan.tip}</p>
      <button className="link" onClick={onReset}>
        Start over with a new brain-dump
      </button>
    </div>
  );
}
