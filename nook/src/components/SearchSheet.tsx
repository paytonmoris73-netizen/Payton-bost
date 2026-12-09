import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Modal } from "./Modal";
import { Icon, type IconName } from "./Icon";
import { searchAll, type SearchResult } from "../search";

const ICON_FOR: Record<SearchResult["kind"], IconName> = {
  conversation: "sparkle",
  note: "note",
  flashcard: "cards",
  assignment: "calendar",
  mistake: "mistake",
};

export function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const conversations = useStore((s) => s.conversations);
  const notes = useStore((s) => s.notes);
  const flashcards = useStore((s) => s.flashcards);
  const assignments = useStore((s) => s.assignments);
  const mistakes = useStore((s) => s.mistakes);

  const results = searchAll(q, { conversations, notes, flashcards, assignments, mistakes });

  function go(r: SearchResult) {
    setQ("");
    onClose();
    if (r.kind === "conversation") nav(`/learn/${r.id}`);
    else if (r.kind === "note") nav(`/notes/${r.id}`);
    else if (r.kind === "flashcard") nav(`/flashcards/${r.id}`);
    else if (r.kind === "assignment") nav("/planner");
    else nav("/mistakes");
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        onClose();
        setQ("");
      }}
      title="Search Nook"
    >
      <input autoFocus className="input" placeholder="Search notes, chats, flashcards, assignments…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-3 flex max-h-[50vh] flex-col gap-1.5 overflow-y-auto">
        {q.trim().length >= 2 && results.length === 0 && <p className="py-6 text-center text-sm text-ink-soft">No matches.</p>}
        {results.map((r) => (
          <button key={`${r.kind}-${r.id}-${r.title}`} onClick={() => go(r)} className="card-flat flex items-center gap-3 px-3.5 py-2.5 text-left">
            <Icon name={ICON_FOR[r.kind]} size={16} className="shrink-0 text-accent-dark" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{r.title}</p>
              <p className="truncate text-[11px] text-ink-faint">{r.subtitle}</p>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
}
