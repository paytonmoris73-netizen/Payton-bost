import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { EmptyState } from "../components/EmptyState";
import { notify } from "../components/Toast";
import { isDue } from "../srs";
import { subjectEmoji } from "../data";
import { fetchAiFlashcards, FlashcardApiError } from "../flashcardApi";

const COUNTS = [5, 10, 15, 20];
type GenMode = "topic" | "notes";

export default function Flashcards() {
  const nav = useNavigate();
  const decks = useStore((s) => s.decks);
  const cards = useStore((s) => s.flashcards);
  const notesList = useStore((s) => s.notes);
  const grade = useStore((s) => s.grade);
  const createDeck = useStore((s) => s.createDeck);
  const addFlashcards = useStore((s) => s.addFlashcards);
  const subjects = useAllSubjects();

  const [blankModal, setBlankModal] = useState(false);
  const [name, setName] = useState("");
  const [subjectId, setSubjectId] = useState<string | null>(null);

  const [genModal, setGenModal] = useState(false);
  const [genMode, setGenMode] = useState<GenMode>("topic");
  const [topic, setTopic] = useState("");
  const [notesText, setNotesText] = useState("");
  const [genSubjectId, setGenSubjectId] = useState<string | null>(null);
  const [count, setCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function create() {
    if (!name.trim()) return;
    const id = createDeck(name.trim(), subjectId);
    setBlankModal(false);
    setName("");
    nav(`/flashcards/${id}`);
  }

  function openGenerate() {
    setError(null);
    setGenModal(true);
  }

  function useNote(n: (typeof notesList)[number]) {
    setGenMode("notes");
    setNotesText(n.body);
    if (n.subjectId) setGenSubjectId(n.subjectId);
  }

  async function generate() {
    const source = genMode === "topic" ? topic.trim() : notesText.trim();
    if (!source || busy) return;
    setBusy(true);
    setError(null);
    try {
      const subjectName = subjects.find((s) => s.id === genSubjectId)?.name;
      const generated = await fetchAiFlashcards({
        mode: genMode,
        topic: genMode === "topic" ? source : undefined,
        notes: genMode === "notes" ? source : undefined,
        subjectName,
        grade,
        count,
      });
      const deckName = genMode === "topic" ? source.slice(0, 60) : (subjectName ? `${subjectName} notes` : "From my notes");
      const id = createDeck(deckName, genSubjectId);
      addFlashcards(id, generated);
      setGenModal(false);
      setTopic("");
      setNotesText("");
      notify(`${generated.length} flashcards generated`, "success");
      nav(`/flashcards/${id}`);
    } catch (e) {
      if (e instanceof FlashcardApiError) setError(e.message);
      else setError("Couldn't generate flashcards right now — try again in a moment, or build the deck by hand.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">Flashcards</h1>
        <button className="icon-btn" onClick={() => setBlankModal(true)} aria-label="New blank deck">
          <Icon name="plus" size={18} />
        </button>
      </div>

      <button onClick={openGenerate} className="card press relative flex items-center gap-3 overflow-hidden p-4 text-left">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-dark">
          <Icon name="sparkle" size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display font-bold text-ink">Generate with AI</span>
          <span className="block text-sm text-ink-soft">Give it a topic or paste your notes — a full deck, built in seconds.</span>
        </span>
        <Icon name="bolt" size={18} className="shrink-0 text-ink-faint" />
      </button>

      {decks.length === 0 ? (
        <EmptyState
          icon="cards"
          title="No flashcards yet"
          body="Turn a topic or your notes into flashcards in seconds, or build a deck from scratch."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <button className="btn-primary" onClick={openGenerate}><Icon name="sparkle" size={16} /> Generate with AI</button>
              <button className="btn-secondary" onClick={() => setBlankModal(true)}>Create by hand</button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {decks.map((d) => {
            const deckCards = cards.filter((c) => c.deckId === d.id);
            const due = deckCards.filter((c) => isDue(c)).length;
            return (
              <button key={d.id} onClick={() => nav(`/flashcards/${d.id}`)} className="card press flex flex-col items-start gap-2 p-4 text-left">
                <span className="text-lg">{subjectEmoji(d.subjectId, subjects)}</span>
                <span className="font-display font-bold text-ink">{d.name}</span>
                <span className="text-xs text-ink-soft">{deckCards.length} cards</span>
                {due > 0 && <span className="pill bg-accent-soft text-accent-dark">{due} due</span>}
              </button>
            );
          })}
        </div>
      )}

      <Modal open={blankModal} onClose={() => setBlankModal(false)} title="New blank deck">
        <div className="flex flex-col gap-3">
          <input className="input" placeholder="Deck name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setSubjectId(null)} className={subjectId === null ? "chip-active" : "chip"}>No subject</button>
            {subjects.map((s) => (
              <button key={s.id} onClick={() => setSubjectId(s.id)} className={subjectId === s.id ? "chip-active" : "chip"}>{s.emoji} {s.name}</button>
            ))}
          </div>
          <button className="btn-primary" onClick={create} disabled={!name.trim()}>Create deck</button>
        </div>
      </Modal>

      <Modal open={genModal} onClose={() => !busy && setGenModal(false)} title="Generate flashcards" wide>
        <div className="flex flex-col gap-4">
          <div className="seg-row flex gap-1.5 rounded-full bg-surface-2 p-1">
            <button className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors ${genMode === "topic" ? "bg-surface shadow-glass-sm text-ink" : "text-ink-soft"}`} onClick={() => setGenMode("topic")}>
              From a topic
            </button>
            <button className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors ${genMode === "notes" ? "bg-surface shadow-glass-sm text-ink" : "text-ink-soft"}`} onClick={() => setGenMode("notes")}>
              From my notes
            </button>
          </div>

          {genMode === "topic" ? (
            <input
              className="input"
              placeholder='e.g. "Photosynthesis", "The Cold War", "Spanish verb conjugation"'
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              autoFocus
            />
          ) : (
            <>
              <textarea
                className="textarea"
                rows={5}
                placeholder="Paste a note, a scanned passage, or any source text — cards are built only from what's here."
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
              />
              {notesList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {notesList.slice(0, 8).map((n) => (
                    <button key={n.id} className="chip" onClick={() => useNote(n)}>{n.title || "Untitled note"}</button>
                  ))}
                </div>
              )}
            </>
          )}

          <div>
            <p className="label mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">Subject</p>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setGenSubjectId(null)} className={genSubjectId === null ? "chip-active" : "chip"}>No subject</button>
              {subjects.map((s) => (
                <button key={s.id} onClick={() => setGenSubjectId(s.id)} className={genSubjectId === s.id ? "chip-active" : "chip"}>{s.emoji} {s.name}</button>
              ))}
            </div>
          </div>

          <div>
            <p className="label mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">How many cards</p>
            <div className="flex gap-1.5">
              {COUNTS.map((n) => (
                <button key={n} onClick={() => setCount(n)} className={count === n ? "chip-active" : "chip"}>{n}</button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red">{error}</p>}

          <button
            className="btn-primary w-full justify-center"
            onClick={generate}
            disabled={busy || (genMode === "topic" ? !topic.trim() : !notesText.trim())}
          >
            {busy ? "Generating…" : <><Icon name="sparkle" size={18} /> Generate {count} flashcards</>}
          </button>
        </div>
      </Modal>
    </div>
  );
}
