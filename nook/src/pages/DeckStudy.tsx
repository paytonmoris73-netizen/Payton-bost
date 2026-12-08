import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { notify } from "../components/Toast";
import { dueLabel, isDue, type Grade } from "../srs";

export default function DeckStudy() {
  const { deckId } = useParams();
  const nav = useNavigate();
  const decks = useStore((s) => s.decks);
  const allCards = useStore((s) => s.flashcards);
  const gradeFlashcard = useStore((s) => s.gradeFlashcard);
  const addFlashcard = useStore((s) => s.addFlashcard);
  const deleteFlashcard = useStore((s) => s.deleteFlashcard);
  const deleteDeck = useStore((s) => s.deleteDeck);
  const logStudySession = useStore((s) => s.logStudySession);

  const deck = decks.find((d) => d.id === deckId);
  const cards = allCards.filter((c) => c.deckId === deckId);
  const due = useMemo(() => cards.filter((c) => isDue(c)), [cards]);

  const [studying, setStudying] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [addModal, setAddModal] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");

  if (!deck) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-ink-soft">This deck no longer exists.</p>
        <button className="btn-primary" onClick={() => nav("/flashcards")}>Back to Flashcards</button>
      </div>
    );
  }

  const queue = studying ? due : [];
  const current = queue[index];

  function grade(g: Grade) {
    if (!current) return;
    gradeFlashcard(current.id, g);
    setFlipped(false);
    if (index + 1 >= queue.length) {
      logStudySession({ subjectId: deck!.subjectId, topic: deck!.name, minutes: Math.max(1, Math.round(queue.length * 0.4)), kind: "flashcards" });
      setStudying(false);
      setIndex(0);
      notify(`Reviewed ${queue.length} cards.`, "success");
    } else {
      setIndex((i) => i + 1);
    }
  }

  if (studying && current) {
    return (
      <div className="flex min-h-dvh flex-col gap-5 px-4 pb-6 pt-6">
        <div className="flex items-center justify-between">
          <button className="icon-btn" onClick={() => setStudying(false)} aria-label="Exit study">
            <Icon name="x" size={18} />
          </button>
          <span className="text-sm font-semibold text-ink-soft">{index + 1} / {queue.length}</span>
          <span className="w-9" />
        </div>
        <div className="mx-auto w-full max-w-sm" style={{ perspective: 1200 }}>
          <button
            onClick={() => setFlipped((f) => !f)}
            className="card flex min-h-64 w-full items-center justify-center p-6 text-center"
            style={{ transformStyle: "preserve-3d", transition: "transform .4s var(--ease-out,ease-out)", transform: flipped ? "rotateY(180deg)" : "none" }}
          >
            <span style={{ backfaceVisibility: "hidden", display: flipped ? "none" : "block" }} className="font-display text-xl font-bold text-ink">
              {current.front}
            </span>
            <span style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", display: flipped ? "block" : "none" }} className="text-lg text-ink">
              {current.back}
            </span>
          </button>
          <p className="mt-3 text-center text-xs text-ink-faint">Tap the card to flip</p>
        </div>

        {flipped ? (
          <div className="mx-auto grid w-full max-w-sm grid-cols-4 gap-2">
            <button onClick={() => grade("again")} className="btn-secondary !bg-red-soft !text-red flex-col !py-3 text-xs">Again</button>
            <button onClick={() => grade("hard")} className="btn-secondary !bg-amber-soft !text-amber flex-col !py-3 text-xs">Hard</button>
            <button onClick={() => grade("good")} className="btn-secondary !bg-green-soft !text-green flex-col !py-3 text-xs">Good</button>
            <button onClick={() => grade("easy")} className="btn-primary flex-col !py-3 text-xs">Easy</button>
          </div>
        ) : (
          <button className="btn-primary mx-auto w-full max-w-sm" onClick={() => setFlipped(true)}>Show answer</button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-6">
      <button className="flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft" onClick={() => nav("/flashcards")}>
        <Icon name="arrow-left" size={16} /> Flashcards
      </button>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">{deck.name}</h1>
        <button className="icon-btn" onClick={() => { deleteDeck(deck.id); nav("/flashcards"); }} aria-label="Delete deck">
          <Icon name="trash" size={16} />
        </button>
      </div>

      {due.length > 0 ? (
        <button className="btn-primary w-full py-4 text-base" onClick={() => { setStudying(true); setIndex(0); setFlipped(false); }}>
          Study {due.length} due card{due.length === 1 ? "" : "s"}
        </button>
      ) : cards.length > 0 ? (
        <div className="card p-4 text-center text-sm text-ink-soft">You're all caught up — 85% mastery on this deck. Check back when cards are due.</div>
      ) : null}

      <button className="btn-secondary" onClick={() => setAddModal(true)}>
        <Icon name="plus" size={16} /> Add card
      </button>

      <div className="card divide-y divide-line">
        {cards.length === 0 && <p className="px-4 py-6 text-center text-sm text-ink-soft">No cards in this deck yet.</p>}
        {cards.map((c) => (
          <div key={c.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{c.front}</p>
              <p className="truncate text-xs text-ink-soft">{c.back}</p>
            </div>
            <span className="pill">{dueLabel(c)}</span>
            <button onClick={() => deleteFlashcard(c.id)} className="icon-btn h-8 w-8" aria-label="Delete card">
              <Icon name="trash" size={14} />
            </button>
          </div>
        ))}
      </div>

      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add flashcard">
        <div className="flex flex-col gap-3">
          <textarea className="textarea" placeholder="Front (question)" value={front} onChange={(e) => setFront(e.target.value)} />
          <textarea className="textarea" placeholder="Back (answer)" value={back} onChange={(e) => setBack(e.target.value)} />
          <button
            className="btn-primary"
            disabled={!front.trim() || !back.trim()}
            onClick={() => {
              addFlashcard(deck.id, front.trim(), back.trim());
              setFront("");
              setBack("");
              setAddModal(false);
            }}
          >
            Add card
          </button>
        </div>
      </Modal>
    </div>
  );
}
