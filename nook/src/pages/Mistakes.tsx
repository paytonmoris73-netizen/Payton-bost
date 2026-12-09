import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { EmptyState } from "../components/EmptyState";
import { subjectName } from "../data";
import { QUESTION_BANK } from "../data";
import { fmtDateTime } from "../lib";
import { detectMistakePatterns } from "../selectors";

export default function Mistakes() {
  const nav = useNavigate();
  const mistakes = useStore((s) => s.mistakes);
  const resolveMistake = useStore((s) => s.resolveMistake);
  const deleteMistake = useStore((s) => s.deleteMistake);
  const createConversation = useStore((s) => s.createConversation);
  const addMessage = useStore((s) => s.addMessage);
  const subjects = useAllSubjects();

  const active = mistakes.filter((m) => !m.resolved);
  const resolved = mistakes.filter((m) => m.resolved);
  const patterns = detectMistakePatterns(mistakes);

  function explain(topic: string, subjectId: string | null) {
    const id = createConversation(subjectId, topic);
    addMessage(id, { role: "user", text: `Can you re-explain ${topic}? I keep getting it wrong.` });
    nav(`/learn/${id}`);
  }

  function practice(topic: string, subjectId: string | null) {
    const questions = QUESTION_BANK.filter((q) => q.topic === topic && (!subjectId || q.subjectId === subjectId));
    if (questions.length === 0) {
      explain(topic, subjectId);
      return;
    }
    nav("/quizzes/play", { state: { questions, topic, subjectId } });
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">My Mistakes</h1>
        <p className="text-sm text-ink-soft">Every mistake is a shortcut to what to practice next.</p>
      </div>

      {patterns.length > 0 && (
        <div className="card flex flex-col gap-2.5 border-amber/40 bg-amber-soft/40 p-4">
          <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
            <Icon name="bolt" size={15} className="text-amber" /> Patterns spotted
          </p>
          {patterns.map((p) => (
            <div key={p.key} className="flex items-center gap-2">
              <span className="flex-1 text-sm text-ink">
                You've missed <span className="font-semibold">{p.topic}</span> {p.count} times.
              </span>
              <button className="btn-sm btn-secondary shrink-0" onClick={() => practice(p.topic, p.subjectId)}>
                Practice
              </button>
            </div>
          ))}
        </div>
      )}

      {active.length === 0 ? (
        <EmptyState icon="mistake" title="Nothing to review" body="Mistakes from quizzes automatically land here so you can turn them into practice." />
      ) : (
        <div className="flex flex-col gap-2.5">
          {active.map((m) => (
            <div key={m.id} className="card p-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="pill">{subjectName(m.subjectId, subjects)} · {m.topic}</span>
                <span className="text-[11px] text-ink-faint">{fmtDateTime(m.createdAt)}</span>
              </div>
              <p className="mb-3 text-sm text-ink">{m.description}</p>
              <div className="flex flex-wrap gap-2">
                <button className="btn-sm btn-secondary" onClick={() => explain(m.topic, m.subjectId)}>Explain it</button>
                <button className="btn-sm btn-secondary" onClick={() => practice(m.topic, m.subjectId)}>Practice it</button>
                <button className="btn-sm btn-ghost ml-auto" onClick={() => resolveMistake(m.id)}>Mark resolved</button>
                <button className="icon-btn h-8 w-8" onClick={() => deleteMistake(m.id)} aria-label="Delete">
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {resolved.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-ink-faint">{resolved.length} resolved</summary>
          <div className="card mt-2 divide-y divide-line">
            {resolved.map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-4 py-3 opacity-60">
                <Icon name="check" size={14} className="text-green" />
                <span className="flex-1 truncate text-sm text-ink">{m.description}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
