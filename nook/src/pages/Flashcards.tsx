import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { EmptyState } from "../components/EmptyState";
import { isDue } from "../srs";
import { subjectEmoji } from "../data";

export default function Flashcards() {
  const nav = useNavigate();
  const decks = useStore((s) => s.decks);
  const cards = useStore((s) => s.flashcards);
  const createDeck = useStore((s) => s.createDeck);
  const subjects = useAllSubjects();
  const [modal, setModal] = useState(false);
  const [name, setName] = useState("");
  const [subjectId, setSubjectId] = useState<string | null>(null);

  function create() {
    if (!name.trim()) return;
    const id = createDeck(name.trim(), subjectId);
    setModal(false);
    setName("");
    nav(`/flashcards/${id}`);
  }

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">Flashcards</h1>
        <button className="icon-btn bg-accent text-on-accent" onClick={() => setModal(true)} aria-label="New deck">
          <Icon name="plus" size={18} />
        </button>
      </div>

      {decks.length === 0 ? (
        <EmptyState icon="cards" title="No flashcards yet" body="Turn your notes into flashcards in seconds, or build a deck from scratch." action={<button className="btn-primary" onClick={() => setModal(true)}>Create flashcards</button>} />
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

      <Modal open={modal} onClose={() => setModal(false)} title="New deck">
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
    </div>
  );
}
