import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { EmptyState } from "../components/EmptyState";
import { Modal } from "../components/Modal";
import { fmtDateTime } from "../lib";
import { subjectEmoji } from "../data";

export default function Notes() {
  const nav = useNavigate();
  const notes = useStore((s) => s.notes);
  const addNote = useStore((s) => s.addNote);
  const subjects = useAllSubjects();
  const [query, setQuery] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteSubject, setPasteSubject] = useState<string | null>(null);
  const [pasteBody, setPasteBody] = useState("");

  const filtered = notes
    .filter((n) => n.title.toLowerCase().includes(query.toLowerCase()) || n.body.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  function create() {
    const id = addNote({ title: "Untitled note", subjectId: null, body: "" });
    nav(`/notes/${id}`);
  }

  function createFromDocument() {
    const id = addNote({ title: pasteTitle.trim() || "Untitled document", subjectId: pasteSubject, body: pasteBody });
    setPasteOpen(false);
    setPasteTitle("");
    setPasteSubject(null);
    setPasteBody("");
    nav(`/notes/${id}`);
  }

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">My Notes</h1>
        <div className="flex items-center gap-2">
          <button className="icon-btn" onClick={() => setPasteOpen(true)} aria-label="Paste a document">
            <Icon name="upload" size={18} />
          </button>
          <button className="icon-btn bg-accent text-on-accent" onClick={create} aria-label="New note">
            <Icon name="plus" size={18} />
          </button>
        </div>
      </div>
      <p className="-mt-2 text-xs text-ink-faint">
        Paste a whole document and it becomes a <span className="font-semibold text-ink-soft">living textbook</span>: summary, key terms, flashcards, a quiz, a visual lesson, and read-aloud — all generated from exactly what you pasted.
      </p>

      <Modal open={pasteOpen} onClose={() => setPasteOpen(false)} title="Paste a document" wide>
        <div className="flex flex-col gap-3">
          <input className="input" placeholder="Title (e.g. Chapter 4 — Cell Biology)" value={pasteTitle} onChange={(e) => setPasteTitle(e.target.value)} autoFocus />
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setPasteSubject(null)} className={pasteSubject === null ? "chip-active" : "chip"}>No subject</button>
            {subjects.map((s) => (
              <button key={s.id} onClick={() => setPasteSubject(s.id)} className={pasteSubject === s.id ? "chip-active" : "chip"}>{s.emoji} {s.name}</button>
            ))}
          </div>
          <textarea className="textarea min-h-[180px]" placeholder="Paste the full document text here…" value={pasteBody} onChange={(e) => setPasteBody(e.target.value)} />
          <button className="btn-primary w-full justify-center" disabled={pasteBody.trim().length < 20} onClick={createFromDocument}>
            Create living textbook
          </button>
        </div>
      </Modal>
      <div className="relative">
        <Icon name="search" size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input className="input !pl-10" placeholder="Search notes…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="note" title="No notes yet" body="Type or paste notes, or save a scanned problem here." action={<button className="btn-primary" onClick={create}>Create a note</button>} />
      ) : (
        <div className="card divide-y divide-line">
          {filtered.map((n) => (
            <button key={n.id} onClick={() => nav(`/notes/${n.id}`)} className="flex w-full items-start gap-3 px-4 py-3.5 text-left">
              <span className="mt-0.5 text-lg">{subjectEmoji(n.subjectId, subjects)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-ink">{n.title || "Untitled note"}</span>
                <span className="block truncate text-xs text-ink-soft">{n.body.slice(0, 80) || "Empty note"}</span>
                <span className="block text-[11px] text-ink-faint">{fmtDateTime(n.updatedAt)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
