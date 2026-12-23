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
        <div className="progress" aria-label={`${done} of ${plan.tasks.length} done`}>
          <div style={{ width: `${pct}%` }} />
        </div>
        <p className="muted small">
          {done} of {plan.tasks.length} done · about {totalMin} min planned
          {streak > 0 && ` · 🔥 ${streak}-day streak`}
        </p>
        {next ? (
          <button className="primary big" onClick={() => onFocus(next.id)}>
            Start: {next.title}
          </button>
        ) : (
          <p className="all-done">🎉 That's everything for today. Rest is part of the plan.</p>
        )}
      </div>

      <ul className="tasks">
        {plan.tasks.map((t) => (
          <li key={t.id} className={`task ${t.done ? "is-done" : ""} ${t.skipped ? "is-skipped" : ""}`}>
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => onToggle(t.id)}
              aria-label={`Mark "${t.title}" ${t.done ? "not done" : "done"}`}
            />
            <button className="task-main" onClick={() => onFocus(t.id)}>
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
