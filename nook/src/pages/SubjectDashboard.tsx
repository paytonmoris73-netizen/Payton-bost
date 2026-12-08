import { useNavigate, useParams } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { ProgressRing } from "../components/ProgressRing";
import { EmptyState } from "../components/EmptyState";
import { topicMasteries, subjectAccuracy } from "../selectors";
import { pct, fmtDateTime } from "../lib";
import { QUESTION_BANK } from "../data";

export default function SubjectDashboard() {
  const { id } = useParams();
  const nav = useNavigate();
  const subjects = useAllSubjects();
  const subject = subjects.find((s) => s.id === id);
  const quizResults = useStore((s) => s.quizResults);
  const sessions = useStore((s) => s.studySessions);
  const conversations = useStore((s) => s.conversations);

  if (!subject) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-ink-soft">Subject not found.</p>
        <button className="btn-primary" onClick={() => nav("/subjects")}>Back to Subjects</button>
      </div>
    );
  }

  const masteries = topicMasteries(quizResults).filter((m) => m.subjectId === subject.id);
  const acc = subjectAccuracy(topicMasteries(quizResults), subject.id);
  const strong = [...masteries].filter((m) => m.total >= 2).sort((a, b) => pct(b.correct, b.total) - pct(a.correct, a.total)).slice(0, 3);
  const weak = [...masteries].filter((m) => m.total >= 2).sort((a, b) => pct(a.correct, a.total) - pct(b.correct, b.total)).slice(0, 3);

  const bankTopics = [...new Set(QUESTION_BANK.filter((q) => q.subjectId === subject.id).map((q) => q.topic))];
  const recentActivity = [
    ...quizResults.filter((r) => r.subjectId === subject.id).map((r) => ({ at: r.at, text: `Quiz completed — ${r.topic}` })),
    ...sessions.filter((s) => s.subjectId === subject.id).map((s) => ({ at: s.at, text: `${s.kind === "flashcards" ? "Flashcards reviewed" : s.kind === "tutor" ? "Tutor session" : s.kind} — ${s.topic}` })),
    ...conversations.filter((c) => c.subjectId === subject.id).map((c) => ({ at: c.updatedAt, text: `Tutor session — ${c.title}` })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 6);

  function practice(topic: string) {
    nav("/quizzes/play", { state: { questions: QUESTION_BANK.filter((q) => q.subjectId === subject!.id && q.topic === topic), topic, subjectId: subject!.id } });
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <button className="flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft" onClick={() => nav("/subjects")}>
        <Icon name="arrow-left" size={16} /> Subjects
      </button>
      <div className="flex items-center gap-3">
        <span className="text-3xl">{subject.emoji}</span>
        <h1 className="font-display text-2xl font-bold text-ink">{subject.name}</h1>
      </div>

      <div className="card flex items-center gap-4 p-4">
        <ProgressRing value={acc} label={`${acc}%`} sublabel="mastery" color={acc >= 70 ? "green" : "amber"} />
        <p className="text-sm text-ink-soft">
          {masteries.reduce((s, m) => s + m.total, 0) === 0
            ? "No practice yet — take a quiz to start building your progress here."
            : "Based on your quiz accuracy across all topics in this subject."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <h2 className="mb-2 text-sm font-bold text-green">Strong areas</h2>
          <div className="flex flex-col gap-1.5">
            {strong.length === 0 && <p className="text-xs text-ink-faint">Not enough data yet.</p>}
            {strong.map((m) => <span key={m.topic} className="pill bg-green-soft text-green">{m.topic}</span>)}
          </div>
        </div>
        <div>
          <h2 className="mb-2 text-sm font-bold text-amber">Needs practice</h2>
          <div className="flex flex-col gap-1.5">
            {weak.length === 0 && <p className="text-xs text-ink-faint">Not enough data yet.</p>}
            {weak.map((m) => (
              <button key={m.topic} onClick={() => practice(m.topic)} className="pill bg-amber-soft text-amber">{m.topic}</button>
            ))}
          </div>
        </div>
      </div>

      {bankTopics.length > 0 && (
        <div>
          <h2 className="mb-2 font-display text-base font-bold text-ink">Topics</h2>
          <div className="flex flex-wrap gap-2">
            {bankTopics.map((t) => {
              const m = masteries.find((x) => x.topic === t);
              const a = m ? pct(m.correct, m.total) : 0;
              const color = !m ? "bg-surface-2 text-ink-soft" : a >= 70 ? "bg-green-soft text-green" : a >= 40 ? "bg-amber-soft text-amber" : "bg-red-soft text-red";
              return (
                <button key={t} onClick={() => practice(t)} className={`rounded-full px-3.5 py-2 text-xs font-semibold ${color}`}>
                  {t}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Recent activity</h2>
        {recentActivity.length === 0 ? (
          <EmptyState icon="graph" title="Nothing yet" body="Study this subject to see your activity show up here." />
        ) : (
          <div className="card divide-y divide-line">
            {recentActivity.map((a, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-ink">{a.text}</span>
                <span className="text-xs text-ink-faint">{fmtDateTime(a.at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
