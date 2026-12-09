import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { subjectAccuracy, topicMasteries, totalStudyMinutes } from "../selectors";
import { DAY_MS, pct, startOfDay } from "../lib";
import { subjectName } from "../data";
import { KnowledgeMap } from "../components/KnowledgeMap";
import { RecommendationCard } from "../components/Recommendations";

type Range = "week" | "month" | "all";

export default function Progress() {
  const nav = useNavigate();
  const sessions = useStore((s) => s.studySessions);
  const quizResults = useStore((s) => s.quizResults);
  const flashcards = useStore((s) => s.flashcards);
  const subjects = useAllSubjects();
  const [range, setRange] = useState<Range>("week");

  const masteries = topicMasteries(quizResults);
  const totalQuestions = quizResults.reduce((s, r) => s + r.attempts.length, 0);
  const totalCorrect = quizResults.reduce((s, r) => s + r.attempts.filter((a) => a.correct).length, 0);
  const since = range === "week" ? startOfDay(Date.now()) - 6 * DAY_MS : range === "month" ? startOfDay(Date.now()) - 29 * DAY_MS : 0;
  const minutes = totalStudyMinutes(sessions, since);

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const day = startOfDay(Date.now()) - (6 - i) * DAY_MS;
    const m = sessions.filter((s) => startOfDay(s.at) === day).reduce((s, x) => s + x.minutes, 0);
    return { day, minutes: m };
  });
  const maxMin = Math.max(30, ...last7.map((d) => d.minutes));

  const subjectsWithData = subjects.map((s) => ({ ...s, acc: subjectAccuracy(masteries, s.id), count: masteries.filter((m) => m.subjectId === s.id).reduce((n, m) => n + m.total, 0) })).filter((s) => s.count > 0);

  const bestDay = [...last7].sort((a, b) => b.minutes - a.minutes)[0];

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <button className="flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft" onClick={() => nav(-1)}>
        <Icon name="arrow-left" size={16} /> Back
      </button>
      <h1 className="font-display text-2xl font-bold text-ink">Your Progress</h1>

      <div className="flex gap-1.5">
        {(["week", "month", "all"] as Range[]).map((r) => (
          <button key={r} onClick={() => setRange(r)} className={range === r ? "chip-active" : "chip"}>
            {r === "week" ? "This Week" : r === "month" ? "This Month" : "All Time"}
          </button>
        ))}
      </div>

      <div className="card p-5">
        <p className="font-display text-4xl font-bold text-ink">{pct(totalCorrect, totalQuestions)}%</p>
        <p className="text-sm text-ink-soft">Overall accuracy across {totalQuestions} questions</p>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <MiniStat value={`${(minutes / 60).toFixed(1)}h`} label="Study time" />
        <MiniStat value={String(flashcards.filter((c) => c.reps > 0).length)} label="Cards reviewed" />
        <MiniStat value={String(masteries.length)} label="Topics touched" />
      </div>

      <div className="card p-4">
        <h2 className="mb-3 font-display font-bold text-ink">Study time (last 7 days)</h2>
        <div className="flex h-32 items-end gap-2">
          {last7.map((d, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex w-full flex-1 items-end">
                <div className="w-full rounded-t-md bg-accent" style={{ height: `${Math.max(4, (d.minutes / maxMin) * 100)}%` }} />
              </div>
              <span className="text-[10px] font-semibold text-ink-faint">{new Date(d.day).toLocaleDateString(undefined, { weekday: "narrow" })}</span>
            </div>
          ))}
        </div>
      </div>

      {subjectsWithData.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-3 font-display font-bold text-ink">Subject Breakdown</h2>
          <div className="flex flex-col gap-2.5">
            {subjectsWithData.map((s) => (
              <div key={s.id}>
                <div className="mb-1 flex justify-between text-xs font-semibold text-ink">
                  <span>{s.emoji} {s.name}</span>
                  <span>{s.acc}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${s.acc}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {masteries.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-3 font-display font-bold text-ink">Knowledge Map</h2>
          <KnowledgeMap masteries={masteries} subjectLabel={(id) => subjectName(id === "general" ? null : id, subjects)} />
        </div>
      )}

      <RecommendationCard />

      <div className="card p-4">
        <h2 className="mb-2 font-display font-bold text-ink">Your Week</h2>
        <ul className="list-disc space-y-1 pl-4 text-sm text-ink-soft">
          <li>You practiced for {(totalStudyMinutes(sessions, startOfDay(Date.now()) - 6 * DAY_MS) / 60).toFixed(1)}h this week.</li>
          {masteries.length > 0 && <li>Your overall accuracy sits at {pct(totalCorrect, totalQuestions)}%.</li>}
          {bestDay && bestDay.minutes > 0 && <li>Your strongest learning day was {new Date(bestDay.day).toLocaleDateString(undefined, { weekday: "long" })}.</li>}
          {masteries.filter((m) => m.total >= 3 && m.correct / m.total < 0.5).slice(0, 1).map((m) => <li key={m.topic}>Consider reviewing {m.topic} — accuracy is below 50% there.</li>)}
        </ul>
      </div>
    </div>
  );
}

function MiniStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="card flex flex-col items-center gap-0.5 py-3.5">
      <span className="font-display text-lg font-bold text-ink">{value}</span>
      <span className="text-[10px] text-ink-faint">{label}</span>
    </div>
  );
}
