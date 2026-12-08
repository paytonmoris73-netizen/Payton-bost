import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { QUESTION_BANK, subjectName } from "../data";
import { useAllSubjects } from "../store";
import type { Difficulty, QuizAttempt, QuizQuestion } from "../types";
import { clamp } from "../lib";

interface LocationState {
  questions?: QuizQuestion[];
  adaptive?: boolean;
  subjectId?: string | null;
  startDifficulty?: Difficulty;
  topic?: string;
}

const ADAPTIVE_LENGTH = 8;

export default function QuizPlay() {
  const nav = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;
  const subjects = useAllSubjects();
  const recordQuizResult = useStore((s) => s.recordQuizResult);

  const staticQuestions = state.questions;
  const [adaptiveDifficulty, setAdaptiveDifficulty] = useState<Difficulty>(state.startDifficulty ?? 2);
  const [askedIds, setAskedIds] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);

  const currentQuestion = useMemo<QuizQuestion | null>(() => {
    if (staticQuestions) return staticQuestions[index] ?? null;
    if (!state.adaptive) return null;
    const pool = QUESTION_BANK.filter((q) => (!state.subjectId || q.subjectId === state.subjectId) && !askedIds.includes(q.id));
    const byDiff = pool.filter((q) => q.difficulty === adaptiveDifficulty);
    const candidates = byDiff.length ? byDiff : pool;
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }, [staticQuestions, index, state.adaptive, state.subjectId, askedIds, adaptiveDifficulty]);

  const total = staticQuestions ? staticQuestions.length : ADAPTIVE_LENGTH;
  const topic = state.topic ?? (currentQuestion ? currentQuestion.topic : "Practice");

  function submit() {
    if (!currentQuestion || revealed) return;
    const correct = selected.trim().toLowerCase() === currentQuestion.answer.trim().toLowerCase();
    setAttempts((a) => [...a, { id: `${currentQuestion.id}-${Date.now()}`, questionId: currentQuestion.id, question: currentQuestion, givenAnswer: selected, correct, at: Date.now() }]);
    setRevealed(true);
    if (state.adaptive) {
      setAdaptiveDifficulty((d) => clamp((correct ? d + 1 : d - 1) as Difficulty, 1, 5) as Difficulty);
      setAskedIds((ids) => [...ids, currentQuestion.id]);
    }
  }

  function next() {
    setSelected("");
    setRevealed(false);
    const isLast = staticQuestions ? index + 1 >= staticQuestions.length : attempts.length >= ADAPTIVE_LENGTH;
    if (isLast) {
      finish();
    } else {
      setIndex((i) => i + 1);
    }
  }

  function finish() {
    const subjectId = state.adaptive ? state.subjectId ?? null : currentQuestion?.subjectId ?? null;
    recordQuizResult(subjectId ?? null, topic, attempts, "practice");
    setDone(true);
  }

  if (done) {
    const correct = attempts.filter((a) => a.correct).length;
    return (
      <div className="flex flex-col items-center gap-5 px-6 py-14 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-accent-soft text-2xl font-bold text-accent-dark">
          {Math.round((correct / attempts.length) * 100)}%
        </span>
        <h1 className="font-display text-2xl font-bold text-ink">
          {correct} / {attempts.length} correct
        </h1>
        <p className="max-w-xs text-sm text-ink-soft">
          {correct === attempts.length ? "Perfect score — nice work!" : "Missed questions were saved to My Mistakes so you can practice them again."}
        </p>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => nav("/mistakes")}>Review mistakes</button>
          <button className="btn-primary" onClick={() => nav("/quizzes")}>Done</button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-ink-soft">No questions available for this selection yet.</p>
        <button className="btn-primary" onClick={() => nav("/quizzes")}>Back to Quizzes</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Exit quiz">
          <Icon name="x" size={18} />
        </button>
        <span className="text-sm font-semibold text-ink-soft">
          Question {(staticQuestions ? index : attempts.length) + 1} of {total}
        </span>
        <span className="pill">{subjectName(currentQuestion.subjectId, subjects)}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(((staticQuestions ? index : attempts.length)) / total) * 100}%` }} />
      </div>

      <div className="card p-5">
        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-ink-faint">{currentQuestion.topic}</p>
        <h2 className="font-display text-lg font-bold text-ink">{currentQuestion.prompt}</h2>
      </div>

      {currentQuestion.choices ? (
        <div className="flex flex-col gap-2">
          {currentQuestion.choices.map((c) => {
            const isCorrect = revealed && c.toLowerCase() === currentQuestion.answer.toLowerCase();
            const isWrong = revealed && selected === c && !isCorrect;
            return (
              <button
                key={c}
                disabled={revealed}
                onClick={() => setSelected(c)}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-medium ${
                  isCorrect ? "border-green bg-green-soft" : isWrong ? "border-red bg-red-soft" : selected === c ? "border-accent bg-accent-soft" : "border-line bg-surface"
                }`}
              >
                {String.fromCharCode(65 + currentQuestion.choices!.indexOf(c))}. {c}
              </button>
            );
          })}
        </div>
      ) : (
        <input className="input" placeholder="Type your answer" value={selected} onChange={(e) => setSelected(e.target.value)} disabled={revealed} />
      )}

      {revealed && (
        <div className={`card-flat p-3.5 text-sm ${attempts.at(-1)?.correct ? "border border-green/40" : "border border-red/40"}`}>
          <p className="font-semibold text-ink">{attempts.at(-1)?.correct ? "Correct!" : `Not quite — the answer is "${currentQuestion.answer}".`}</p>
          <p className="mt-1 text-ink-soft">{currentQuestion.explanation}</p>
        </div>
      )}

      {!revealed ? (
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={next}>Skip</button>
          <button className="btn-primary flex-1" disabled={!selected} onClick={submit}>Submit</button>
        </div>
      ) : (
        <button className="btn-primary" onClick={next}>
          {((staticQuestions ? index + 1 >= staticQuestions.length : attempts.length >= ADAPTIVE_LENGTH)) ? "See results" : "Next question"}
        </button>
      )}
    </div>
  );
}
