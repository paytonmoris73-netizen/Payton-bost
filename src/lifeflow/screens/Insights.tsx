import { useMemo } from "react";
import { useData } from "../data/store";
import { addDays, formatDate, todayIn } from "../lib/dates";
import { goalProgress, habitWeek } from "../lib/progress";
import { hrefFor } from "../lib/route";
import { useNow } from "../lib/useNow";
import { BarChart } from "../ui/BarChart";
import { EmptyState } from "../ui/EmptyState";
import { Glass } from "../ui/Glass";
import { PageHead } from "../ui/PageHead";
import { ProgressRing } from "../ui/ProgressRing";

/** Every number here is computed from stored data. Nothing is estimated or invented. */
export function Insights() {
  const { tasks, habits, sessions, goals, homework, settings } = useData();
  const { today } = useNow(settings.timeZone);

  const stats = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
    const completedBy = days.map((d) => ({
      label: formatDate(d, { weekday: "short" }),
      value: tasks.filter((t) => t.completedAt && todayIn(settings.timeZone, new Date(t.completedAt)) === d).length,
    }));
    const weekSessions = sessions.filter((s) => days.includes(todayIn(settings.timeZone, new Date(s.at))));
    const answered = weekSessions.reduce((n, s) => n + s.total, 0);
    const correct = weekSessions.reduce((n, s) => n + s.correct, 0);
    const active = habits.filter((h) => !h.paused).map((h) => habitWeek(h, today, settings.weekStartsOn));
    const due = active.reduce((n, w) => n + w.due, 0);
    const done = active.reduce((n, w) => n + w.done, 0);
    const horizon = addDays(today, 7);
    const deadlines = [
      ...tasks.filter((t) => !t.done && t.dueDate && t.dueDate >= today && t.dueDate <= horizon).map((t) => ({ id: t.id, title: t.title, date: t.dueDate as string, kind: "Task" })),
      ...homework.filter((h) => h.status !== "done" && h.dueDate && h.dueDate >= today && h.dueDate <= horizon).map((h) => ({ id: h.id, title: h.title, date: h.dueDate as string, kind: "Homework" })),
    ].sort((a, b) => a.date.localeCompare(b.date));
    return {
      completedBy, completedWeek: completedBy.reduce((n, d) => n + d.value, 0), weekSessions: weekSessions.length, answered, correct, due, done, deadlines,
    };
  }, [tasks, habits, sessions, homework, settings.timeZone, settings.weekStartsOn, today]);

  const activeGoals = goals.filter((g) => !g.completed);
  const hasActivity = tasks.length + habits.length + sessions.length + goals.length + homework.length > 0;

  if (!hasActivity) {
    return (
      <div className="page">
        <PageHead eyebrow="Insights" title="Your activity" />
        <Glass><EmptyState title="Nothing to show yet" actions={<a className="btn btn--primary" href={hrefFor("tasks")}>Add a task</a>}>
          Insights are calculated only from what you do in the app: tasks you finish, habits you tick, study sessions and goal progress. Use LifeFlow for a bit and they will appear here.
        </EmptyState></Glass>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHead eyebrow="Insights" title="Your activity" sub="Last 7 days, calculated from your own data." />
      <div className="card-grid">
        <Glass aria-labelledby="i-tasks">
          <h2 className="section-title" id="i-tasks">Tasks completed</h2>
          <p className="page-sub" style={{ marginBottom: 8 }}>{stats.completedWeek} in the last 7 days</p>
          <BarChart data={stats.completedBy} label="Tasks completed per day" unit="tasks" />
        </Glass>

        <Glass aria-labelledby="i-habits">
          <h2 className="section-title" id="i-habits" style={{ marginBottom: 8 }}>Habits this week</h2>
          {stats.due === 0 ? <p className="page-sub">No habits are due yet this week.</p> : (
            <div className="progress-wrap">
              <ProgressRing value={stats.done / stats.due} label={`${stats.done} of ${stats.due} habit check-ins done`} />
              <div className="progress-text"><strong>{stats.done} of {stats.due}</strong><span className="page-sub">planned check-ins done so far</span></div>
            </div>
          )}
        </Glass>

        <Glass aria-labelledby="i-study">
          <h2 className="section-title" id="i-study" style={{ marginBottom: 8 }}>Study</h2>
          {stats.weekSessions === 0 ? <p className="page-sub">No study sessions in the last 7 days.</p> : (
            <div className="progress-text">
              <strong>{stats.weekSessions} {stats.weekSessions === 1 ? "session" : "sessions"}</strong>
              <span className="page-sub">{stats.answered > 0 ? `${stats.correct} of ${stats.answered} answers or cards right (${Math.round((stats.correct / stats.answered) * 100)}%)` : ""}</span>
            </div>
          )}
        </Glass>

        <Glass aria-labelledby="i-deadlines">
          <h2 className="section-title" id="i-deadlines" style={{ marginBottom: 8 }}>Deadlines this week</h2>
          {stats.deadlines.length === 0 ? <p className="page-sub">No deadlines in the next 7 days.</p> : (
            <ul className="mini-list">
              {stats.deadlines.map((d) => (
                <li key={`${d.kind}-${d.id}`} className="upcoming-item">
                  <div className="upcoming-date"><b>{formatDate(d.date, { day: "numeric" })}</b><small>{formatDate(d.date, { month: "short" })}</small></div>
                  <div className="upcoming-body"><div className="t">{d.title}</div><div className="m">{d.kind}</div></div>
                </li>
              ))}
            </ul>
          )}
        </Glass>

        <Glass aria-labelledby="i-goals" style={{ gridColumn: "1 / -1" }}>
          <h2 className="section-title" id="i-goals" style={{ marginBottom: 8 }}>Goal progress</h2>
          {activeGoals.length === 0 ? <p className="page-sub">No active goals.</p> : (
            <ul className="mini-list">
              {activeGoals.map((g) => {
                const p = goalProgress(g, tasks);
                return (
                  <li key={g.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><strong>{g.title}</strong><span>{p ? `${p.done} of ${p.total}` : "No milestones yet"}</span></div>
                    <div className="bar" role="img" aria-label={p ? `${Math.round(p.pct * 100)} percent` : "No progress data"}><span style={{ width: `${(p?.pct ?? 0) * 100}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          )}
        </Glass>
      </div>
    </div>
  );
}
