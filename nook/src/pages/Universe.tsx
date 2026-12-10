import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { EmptyState } from "../components/EmptyState";
import { topicMasteries, masteryColorClass } from "../selectors";
import { fmtDue, pct } from "../lib";

/**
 * Knowledge Universe: a real relationship explorer, not a decorative graph.
 * Pick a subject, pick a topic, and see exactly what's actually connected to
 * it in your own data — notes, visual lessons, past mistakes, and open goals
 * — plus whether it honestly needs more practice.
 */
export default function Universe() {
  const nav = useNavigate();
  const subjects = useAllSubjects();
  const notes = useStore((s) => s.notes);
  const lessons = useStore((s) => s.lessons);
  const mistakes = useStore((s) => s.mistakes);
  const assignments = useStore((s) => s.assignments);
  const examPlans = useStore((s) => s.examPlans);
  const quizResults = useStore((s) => s.quizResults);
  const createConversation = useStore((s) => s.createConversation);

  const masteries = useMemo(() => topicMasteries(quizResults), [quizResults]);
  const subjectsWithData = useMemo(() => {
    const ids = new Set<string>();
    for (const m of masteries) if (m.subjectId !== "general") ids.add(m.subjectId);
    for (const n of notes) if (n.subjectId) ids.add(n.subjectId);
    for (const l of lessons) if (l.subjectId) ids.add(l.subjectId);
    return subjects.filter((s) => ids.has(s.id));
  }, [masteries, notes, lessons, subjects]);

  const [subjectId, setSubjectId] = useState<string | null>(subjectsWithData[0]?.id ?? null);
  const [topic, setTopic] = useState<string | null>(null);

  const topics = masteries.filter((m) => m.subjectId === subjectId);

  const linkedNotes = subjectId ? notes.filter((n) => n.subjectId === subjectId) : [];
  const linkedLessons = subjectId
    ? lessons.filter((l) => l.subjectId === subjectId && (!topic || l.topic.toLowerCase().includes(topic.toLowerCase()) || topic.toLowerCase().includes(l.topic.toLowerCase())))
    : [];
  const linkedMistakes = subjectId && topic ? mistakes.filter((m) => m.subjectId === subjectId && m.topic === topic && !m.resolved) : [];
  const linkedAssignments = subjectId ? assignments.filter((a) => a.subjectId === subjectId && a.completion < 100) : [];
  const linkedExams = subjectId ? examPlans.filter((e) => e.subjectId === subjectId && e.examDate > Date.now() && (!topic || e.topics.some((t) => t.toLowerCase() === topic.toLowerCase()))) : [];

  const activeMastery = topic ? topics.find((m) => m.topic === topic) : null;
  const needsPractice = !!activeMastery && activeMastery.total >= 3 && pct(activeMastery.correct, activeMastery.total) < 60;

  function askAboutTopic() {
    if (!topic) return;
    const id = createConversation(subjectId, topic);
    nav(`/learn/${id}?ask=${encodeURIComponent(`Can you help me get better at "${topic}"? I've been struggling with it.`)}`);
  }

  if (subjectsWithData.length === 0) {
    return (
      <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
        <h1 className="font-display text-2xl font-bold text-ink">Knowledge Universe</h1>
        <EmptyState icon="graph" title="Nothing to map yet" body="Take a few quizzes, add some notes, or build a visual lesson — the universe fills in from what you actually do." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Knowledge Universe</h1>
        <p className="text-sm text-ink-soft">Every subject, topic, note, lesson and mistake — how it's all actually connected.</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {subjectsWithData.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setSubjectId(s.id);
              setTopic(null);
            }}
            className={subjectId === s.id ? "chip-active" : "chip"}
          >
            {s.emoji} {s.name}
          </button>
        ))}
      </div>

      {topics.length === 0 ? (
        <EmptyState icon="target" title="No topics tracked yet" body="Take a quiz in this subject to start building its map." />
      ) : (
        <div className="flex flex-wrap gap-2">
          {topics.map((m) => (
            <button key={m.topic} onClick={() => setTopic(topic === m.topic ? null : m.topic)} className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold ${masteryColorClass(m)} ${topic === m.topic ? "ring-2 ring-accent" : ""}`}>
              {m.topic}
            </button>
          ))}
        </div>
      )}

      {topic && (
        <div className="card flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">{topic}</h2>
            {activeMastery && activeMastery.total >= 3 && (
              <span className={`pill ${needsPractice ? "bg-red-soft text-red" : "bg-green-soft text-green"}`}>{pct(activeMastery.correct, activeMastery.total)}% accuracy</span>
            )}
          </div>
          {needsPractice && (
            <div className="flex items-center gap-2 rounded-xl bg-red-soft px-3 py-2 text-xs font-semibold text-red">
              <Icon name="alert" size={14} className="shrink-0" /> This one honestly needs more practice.
            </div>
          )}

          <ConnectionList icon="note" label="Notes" items={linkedNotes.map((n) => ({ key: n.id, label: n.title, onClick: () => nav(`/notes/${n.id}`) }))} />
          <ConnectionList icon="map" label="Visual lessons" items={linkedLessons.map((l) => ({ key: l.id, label: l.topic, onClick: () => nav(`/learn/lessons/${l.id}`) }))} />
          <ConnectionList icon="mistake" label="Open mistakes" items={linkedMistakes.map((m) => ({ key: m.id, label: m.description, onClick: () => nav("/mistakes") }))} />
          <ConnectionList
            icon="calendar"
            label="Open goals"
            items={[
              ...linkedAssignments.map((a) => ({ key: a.id, label: `${a.title} — ${fmtDue(a.dueAt)}`, onClick: () => nav("/planner") })),
              ...linkedExams.map((e) => ({ key: e.id, label: `${e.examName} exam — ${fmtDue(e.examDate)}`, onClick: () => nav("/planner") })),
            ]}
          />

          <div className="flex flex-wrap gap-2 border-t border-line pt-3">
            <button className="chip" onClick={askAboutTopic}>
              <Icon name="sparkle" size={14} /> Ask tutor
            </button>
            <button className="chip" onClick={() => nav(`/quizzes/play`, { state: { adaptive: true, subjectId, startDifficulty: 2 } })}>
              <Icon name="quiz" size={14} /> Quiz myself
            </button>
            <button className="chip" onClick={() => nav(`/learn/lessons?topic=${encodeURIComponent(topic)}&subject=${encodeURIComponent(subjectId ?? "")}`)}>
              <Icon name="map" size={14} /> Build a lesson
            </button>
          </div>
        </div>
      )}

      {!topic && (
        <div>
          <h2 className="mb-2 font-display text-base font-bold text-ink">In {subjects.find((s) => s.id === subjectId)?.name}</h2>
          <ConnectionList icon="note" label="Notes" items={linkedNotes.map((n) => ({ key: n.id, label: n.title, onClick: () => nav(`/notes/${n.id}`) }))} />
          <ConnectionList icon="map" label="Visual lessons" items={linkedLessons.map((l) => ({ key: l.id, label: l.topic, onClick: () => nav(`/learn/lessons/${l.id}`) }))} />
          <ConnectionList
            icon="calendar"
            label="Open goals"
            items={[
              ...linkedAssignments.map((a) => ({ key: a.id, label: `${a.title} — ${fmtDue(a.dueAt)}`, onClick: () => nav("/planner") })),
              ...linkedExams.map((e) => ({ key: e.id, label: `${e.examName} exam — ${fmtDue(e.examDate)}`, onClick: () => nav("/planner") })),
            ]}
          />
          <p className="px-1 text-xs text-ink-faint">Tap a topic above to see its mistakes and get topic-specific actions.</p>
        </div>
      )}
    </div>
  );
}

function ConnectionList({ icon, label, items }: { icon: "note" | "map" | "mistake" | "calendar"; label: string; items: { key: string; label: string; onClick: () => void }[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-faint">
        <Icon name={icon} size={13} /> {label} ({items.length})
      </p>
      <div className="flex flex-col gap-1">
        {items.map((item) => (
          <button key={item.key} onClick={item.onClick} className="truncate rounded-lg bg-surface-2 px-3 py-2 text-left text-xs font-medium text-ink">
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
