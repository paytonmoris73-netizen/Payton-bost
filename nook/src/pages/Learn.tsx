import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { EmptyState } from "../components/EmptyState";
import { fmtDateTime } from "../lib";
import { subjectEmoji } from "../data";

export default function Learn() {
  const nav = useNavigate();
  const subjects = useAllSubjects();
  const conversations = useStore((s) => s.conversations);
  const createConversation = useStore((s) => s.createConversation);

  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);

  function start(subjectId: string | null) {
    const id = createConversation(subjectId, null);
    nav(`/learn/${id}`);
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">AI Tutor</h1>
        <p className="text-sm text-ink-soft">Ask anything — the tutor hints before it answers.</p>
      </div>

      <button onClick={() => start(null)} className="btn-primary w-full justify-start px-5 py-4 text-base">
        <Icon name="sparkle" size={20} /> Ask your AI tutor
      </button>

      <button onClick={() => nav("/learn/lessons")} className="btn-secondary w-full justify-start px-5 py-4 text-base">
        <Icon name="map" size={20} /> Animated visual lessons
      </button>

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Start by subject</h2>
        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <button key={s.id} onClick={() => start(s.id)} className="chip">
              {s.emoji} {s.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Conversations</h2>
        {sorted.length === 0 ? (
          <EmptyState icon="sparkle" title="Ask your first question" body="Pick a subject above, or ask anything and the tutor will figure out what you need." />
        ) : (
          <div className="card divide-y divide-line">
            {sorted.map((c) => (
              <button key={c.id} onClick={() => nav(`/learn/${c.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-lg">{subjectEmoji(c.subjectId, subjects)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{c.title}</span>
                  <span className="block text-xs text-ink-faint">{fmtDateTime(c.updatedAt)} · {c.messages.length} messages</span>
                </span>
                <Icon name="chevron-right" size={18} className="shrink-0 text-ink-faint" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
