import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { EmptyState } from "../components/EmptyState";
import { subjectName } from "../data";
import { fmtDateTime, pct } from "../lib";
import type { Difficulty } from "../types";

const DIFFICULTIES: { id: Difficulty | "mixed"; label: string }[] = [
  { id: "mixed", label: "Mixed" },
  { id: 1, label: "Easy" },
  { id: 3, label: "Medium" },
  { id: 5, label: "Hard" },
];

export default function Quizzes() {
  const nav = useNavigate();
  const subjects = useAllSubjects();
  const notes = useStore((s) => s.notes);
  const decks = useStore((s) => s.decks);
  const cards = useStore((s) => s.flashcards);
  const results = useStore((s) => s.quizResults);
  const [subjectId, setSubjectId] = useState<string | null>(subjects[0]?.id ?? null);
  const [difficulty, setDifficulty] = useState<Difficulty | "mixed">("mixed");

  function startSubjectQuiz() {
    nav("/quizzes/play", { state: { adaptive: true, subjectId, startDifficulty: difficulty === "mixed" ? 2 : difficulty } });
  }

  function startFromDeck(deckId: string, deckName: string, deckSubject: string | null) {
    const deckCards = cards.filter((c) => c.deckId === deckId);
    const questions = deckCards.slice(0, 10).map((c) => ({
      id: c.id,
      type: "short" as const,
      prompt: c.front,
      answer: c.back,
      explanation: c.back,
      subjectId: deckSubject,
      topic: deckName,
      difficulty: 2 as Difficulty,
    }));
    nav("/quizzes/play", { state: { questions, topic: deckName, subjectId: deckSubject } });
  }

  const recent = [...results].sort((a, b) => b.at - a.at).slice(0, 6);

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <h1 className="font-display text-2xl font-bold text-ink">Quizzes</h1>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="font-display font-bold text-ink">Practice Test</h2>
        <div className="flex flex-wrap gap-1.5">
          {subjects.map((s) => (
            <button key={s.id} onClick={() => setSubjectId(s.id)} className={subjectId === s.id ? "chip-active" : "chip"}>{s.emoji} {s.name}</button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {DIFFICULTIES.map((d) => (
            <button key={d.id} onClick={() => setDifficulty(d.id)} className={difficulty === d.id ? "chip-active" : "chip"}>{d.label}</button>
          ))}
        </div>
        <button className="btn-primary" onClick={startSubjectQuiz}>
          <Icon name="quiz" size={16} /> Start quiz
        </button>
      </div>

      {decks.length > 0 && (
        <div>
          <h2 className="mb-2 font-display text-base font-bold text-ink">Quiz from a deck</h2>
          <div className="flex flex-wrap gap-2">
            {decks.map((d) => (
              <button key={d.id} className="chip" onClick={() => startFromDeck(d.id, d.name, d.subjectId)}>
                {d.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {notes.length > 0 && (
        <div>
          <h2 className="mb-2 font-display text-base font-bold text-ink">Quiz from notes</h2>
          <div className="flex flex-wrap gap-2">
            {notes.slice(0, 8).map((n) => (
              <button key={n.id} className="chip" onClick={() => nav(`/notes/${n.id}`)}>
                {n.title || "Untitled"}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="mb-2 font-display text-base font-bold text-ink">Recent results</h2>
        {recent.length === 0 ? (
          <EmptyState icon="quiz" title="No quizzes yet" body="Start a practice test above, or generate one from your notes." />
        ) : (
          <div className="card divide-y divide-line">
            {recent.map((r) => {
              const correct = r.attempts.filter((a) => a.correct).length;
              return (
                <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{r.topic} · {subjectName(r.subjectId, subjects)}</p>
                    <p className="text-xs text-ink-faint">{fmtDateTime(r.at)}</p>
                  </div>
                  <span className={`pill ${pct(correct, r.attempts.length) >= 70 ? "bg-green-soft text-green" : "bg-amber-soft text-amber"}`}>
                    {correct}/{r.attempts.length}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
