import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { EmptyState } from "../components/EmptyState";
import { subjectEmoji } from "../data";
import { fmtDateTime } from "../lib";
import { buildOfflineLesson } from "../lessonEngine";
import { fetchAiLesson, LessonApiError } from "../lessonApi";

const SOURCE_LABEL: Record<string, string> = { builtin: "Verified lesson", math: "Worked out live", notes: "From your notes", ai: "AI-generated" };

export default function LessonStart() {
  const nav = useNavigate();
  const subjects = useAllSubjects();
  const lessons = useStore((s) => s.lessons);
  const addLesson = useStore((s) => s.addLesson);
  const deleteLesson = useStore((s) => s.deleteLesson);

  const [searchParams] = useSearchParams();
  const [topic, setTopic] = useState(searchParams.get("topic") ?? "");
  const [subjectId, setSubjectId] = useState<string | null>(searchParams.get("subject"));
  const [context, setContext] = useState("");
  const [showContext, setShowContext] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    const trimmed = topic.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const offline = buildOfflineLesson({ topic: trimmed, subjectId, context: context.trim() || undefined });
      if (offline) {
        const id = addLesson(offline);
        nav(`/learn/lessons/${id}`);
        return;
      }
      const subjectName = subjects.find((s) => s.id === subjectId)?.name;
      const ai = await fetchAiLesson({ topic: trimmed, subjectId, subjectName });
      const id = addLesson(ai);
      nav(`/learn/lessons/${id}`);
    } catch (e) {
      if (e instanceof LessonApiError) setError(e.message);
      else setError("Couldn't build a lesson for that topic right now — try pasting source notes below, or try a math expression or a topic like \"Pythagorean theorem\" or \"photosynthesis\".");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Visual Lessons</h1>
        <p className="text-sm text-ink-soft">An animated whiteboard walks through a topic, step by step, with narration.</p>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <input
          className="input"
          placeholder='Try "Pythagorean theorem", "2x + 3 = 11", or "photosynthesis"'
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && generate()}
          autoFocus
        />
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setSubjectId(null)} className={subjectId === null ? "chip-active" : "chip"}>No subject</button>
          {subjects.map((s) => (
            <button key={s.id} onClick={() => setSubjectId(s.id)} className={subjectId === s.id ? "chip-active" : "chip"}>{s.emoji} {s.name}</button>
          ))}
        </div>

        <button className="text-left text-xs font-semibold text-accent-dark" onClick={() => setShowContext((v) => !v)}>
          {showContext ? "Hide" : "Have notes to teach from?"}
        </button>
        {showContext && (
          <textarea
            className="textarea"
            rows={4}
            placeholder="Paste a note, a scanned passage, or any source text — the lesson will be built only from what's here."
            value={context}
            onChange={(e) => setContext(e.target.value)}
          />
        )}

        {error && <p className="text-sm text-red">{error}</p>}

        <button className="btn-primary w-full justify-center" onClick={generate} disabled={!topic.trim() || busy}>
          {busy ? "Building lesson…" : <><Icon name="sparkle" size={18} /> Build the lesson</>}
        </button>
        <p className="text-xs text-ink-faint">
          Covers hand-checked lessons for common topics, any math expression or equation, and anything from pasted notes — otherwise it asks the configured AI, clearly labeled as AI-generated.
        </p>
      </div>

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Saved lessons</h2>
        {lessons.length === 0 ? (
          <EmptyState icon="map" title="No lessons yet" body="Type a topic above to build your first animated lesson." />
        ) : (
          <div className="card divide-y divide-line">
            {lessons.map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-4 py-3">
                <button onClick={() => nav(`/learn/lessons/${l.id}`)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-lg">{subjectEmoji(l.subjectId, subjects)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{l.topic}</span>
                    <span className="block text-xs text-ink-faint">{SOURCE_LABEL[l.source]} · {l.sections.length} sections · {fmtDateTime(l.createdAt)}</span>
                  </span>
                </button>
                <button className="icon-btn" aria-label="Delete lesson" onClick={() => deleteLesson(l.id)}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
