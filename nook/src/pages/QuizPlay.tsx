import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { QUESTION_BANK, subjectName } from "../data";
import { useAllSubjects } from "../store";
import type { Difficulty, QuizAttempt, QuizQuestion } from "../types";
import { clamp } from "../lib";
import { shuffle } from "../textTools";

interface LocationState {
  questions?: QuizQuestion[];
  adaptive?: boolean;
  subjectId?: string | null;
  startDifficulty?: Difficulty;
  topic?: string;
  /** Exam Simulator extension: a total time budget in minutes. When set, a countdown shows and the exam auto-submits at zero. Omitted everywhere else — fully backward compatible. */
  timerMinutes?: number;
  /** Exam Simulator extension: shows a fuller review-recommendations screen on finish instead of the plain practice-quiz summary. */
  examMode?: boolean;
}

function fmtClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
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
  const [multiSelected, setMultiSelected] = useState<string[]>([]);
  const [matchPairs, setMatchPairs] = useState<Record<string, string>>({});
  const [activeLeft, setActiveLeft] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(state.timerMinutes ? Math.round(state.timerMinutes * 60) : null);

  useEffect(() => {
    if (secondsLeft === null || done) return;
    if (secondsLeft <= 0) {
      finish();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => (s === null ? null : s - 1)), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, done]);

  const currentQuestion = useMemo<QuizQuestion | null>(() => {
    if (staticQuestions) return staticQuestions[index] ?? null;
    if (!state.adaptive) return null;
    const pool = QUESTION_BANK.filter((q) => (!state.subjectId || q.subjectId === state.subjectId) && !askedIds.includes(q.id));
    const byDiff = pool.filter((q) => q.difficulty === adaptiveDifficulty);
    const candidates = byDiff.length ? byDiff : pool;
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }, [staticQuestions, index, state.adaptive, state.subjectId, askedIds, adaptiveDifficulty]);

  const shuffledRights = useMemo(() => {
    if (currentQuestion?.type === "matching" && currentQuestion.pairs) return shuffle(currentQuestion.pairs.map((p) => p.right));
    return [];
  }, [currentQuestion]);

  const total = staticQuestions ? staticQuestions.length : ADAPTIVE_LENGTH;
  const topic = state.topic ?? (currentQuestion ? currentQuestion.topic : "Practice");

  function submit() {
    if (!currentQuestion || revealed) return;
    let correct: boolean;
    let givenAnswer: string;
    if (currentQuestion.type === "matching" && currentQuestion.pairs) {
      correct = currentQuestion.pairs.length === Object.keys(matchPairs).length && currentQuestion.pairs.every((p) => matchPairs[p.left] === p.right);
      givenAnswer = JSON.stringify(matchPairs);
    } else if (currentQuestion.type === "multiselect") {
      const correctSet = currentQuestion.answer.split(",").map((s) => s.trim().toLowerCase()).sort();
      const givenSet = [...multiSelected].map((s) => s.toLowerCase()).sort();
      correct = JSON.stringify(correctSet) === JSON.stringify(givenSet);
      givenAnswer = multiSelected.join(", ");
    } else {
      correct = selected.trim().toLowerCase() === currentQuestion.answer.trim().toLowerCase();
      givenAnswer = selected;
    }
    setAttempts((a) => [...a, { id: `${currentQuestion.id}-${Date.now()}`, questionId: currentQuestion.id, question: currentQuestion, givenAnswer, correct, at: Date.now() }]);
    setRevealed(true);
    if (state.adaptive) {
      setAdaptiveDifficulty((d) => clamp((correct ? d + 1 : d - 1) as Difficulty, 1, 5) as Difficulty);
      setAskedIds((ids) => [...ids, currentQuestion.id]);
    }
  }

  function next() {
    setSelected("");
    setMultiSelected([]);
    setMatchPairs({});
    setActiveLeft(null);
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
    recordQuizResult(subjectId ?? null, topic, attempts, state.examMode ? "exam" : "practice");
    setDone(true);
  }

  if (done) {
    const correct = attempts.filter((a) => a.correct).length;
    const missedTopics = [...new Set(attempts.filter((a) => !a.correct).map((a) => a.question.topic))];
    return (
      <div className="flex flex-col items-center gap-5 px-6 py-14 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-accent-soft text-2xl font-bold text-accent-dark">
          {attempts.length > 0 ? Math.round((correct / attempts.length) * 100) : 0}%
        </span>
        <h1 className="font-display text-2xl font-bold text-ink">
          {correct} / {attempts.length} correct
        </h1>
        <p className="max-w-xs text-sm text-ink-soft">
          {attempts.length === 0
            ? "Time ran out before you answered any questions."
            : correct === attempts.length
              ? "Perfect score — nice work!"
              : "Missed questions were saved to My Mistakes so you can practice them again."}
        </p>

        {state.examMode && missedTopics.length > 0 && (
          <div className="card w-full max-w-xs p-4 text-left">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-faint">Review recommendations</p>
            <div className="flex flex-col gap-1.5">
              {missedTopics.map((t) => (
                <div key={t} className="flex items-center gap-2 rounded-lg bg-red-soft px-3 py-2 text-xs font-semibold text-red">
                  <Icon name="alert" size={13} className="shrink-0" /> {t}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => nav("/mistakes")}>Review mistakes</button>
          <button className="btn-primary" onClick={() => nav(state.examMode ? "/exam" : "/quizzes")}>Done</button>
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
        {secondsLeft !== null ? (
          <span className={`pill ${secondsLeft < 60 ? "bg-red-soft text-red" : ""}`}>
            <Icon name="clock" size={12} /> {fmtClock(Math.max(0, secondsLeft))}
          </span>
        ) : (
          <span className="pill">{subjectName(currentQuestion.subjectId, subjects)}</span>
        )}
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(((staticQuestions ? index : attempts.length)) / total) * 100}%` }} />
      </div>

      <div className="card p-5">
        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-ink-faint">{currentQuestion.topic}</p>
        <h2 className="font-display text-lg font-bold text-ink">{currentQuestion.prompt}</h2>
      </div>

      {currentQuestion.type === "matching" && currentQuestion.pairs ? (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              {currentQuestion.pairs.map((p) => (
                <button
                  key={p.left}
                  disabled={revealed}
                  onClick={() => setActiveLeft(p.left)}
                  className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium ${
                    activeLeft === p.left ? "border-accent bg-accent-soft" : matchPairs[p.left] ? "border-line bg-surface-2 opacity-60" : "border-line bg-surface"
                  }`}
                >
                  {p.left}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              {shuffledRights.map((right) => {
                const pairedLeft = Object.entries(matchPairs).find(([, r]) => r === right)?.[0];
                const isCorrectPair = revealed && !!pairedLeft && currentQuestion.pairs!.find((p) => p.left === pairedLeft)?.right === right;
                const isWrongPair = revealed && !!pairedLeft && !isCorrectPair;
                return (
                  <button
                    key={right}
                    disabled={revealed || !!pairedLeft}
                    onClick={() => {
                      if (activeLeft) {
                        setMatchPairs((m) => ({ ...m, [activeLeft]: right }));
                        setActiveLeft(null);
                      }
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium ${
                      isCorrectPair ? "border-green bg-green-soft" : isWrongPair ? "border-red bg-red-soft" : pairedLeft ? "border-line bg-surface-2 opacity-60" : "border-line bg-surface"
                    }`}
                  >
                    {right}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-ink-faint">
            Tap a term on the left, then its match on the right. {Object.keys(matchPairs).length}/{currentQuestion.pairs.length} matched.
          </p>
        </div>
      ) : currentQuestion.type === "multiselect" && currentQuestion.choices ? (
        <div className="flex flex-col gap-2">
          {currentQuestion.choices.map((c) => {
            const correctSet = currentQuestion.answer.split(",").map((s) => s.trim().toLowerCase());
            const checked = multiSelected.includes(c);
            const isCorrectChoice = revealed && correctSet.includes(c.toLowerCase());
            const isWrongChecked = revealed && checked && !isCorrectChoice;
            return (
              <button
                key={c}
                disabled={revealed}
                onClick={() => setMultiSelected((sel) => (sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c]))}
                className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-medium ${
                  isCorrectChoice ? "border-green bg-green-soft" : isWrongChecked ? "border-red bg-red-soft" : checked ? "border-accent bg-accent-soft" : "border-line bg-surface"
                }`}
              >
                <span className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${checked ? "border-accent bg-accent" : "border-line"}`}>
                  {checked && <Icon name="check" size={10} className="text-on-accent" />}
                </span>
                {c}
              </button>
            );
          })}
        </div>
      ) : currentQuestion.choices ? (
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
          <p className="font-semibold text-ink">
            {attempts.at(-1)?.correct
              ? "Correct!"
              : currentQuestion.type === "matching"
                ? "Not quite — see the correct pairs above."
                : currentQuestion.type === "multiselect"
                  ? `Not quite — the correct choices are ${currentQuestion.answer}.`
                  : `Not quite — the answer is "${currentQuestion.answer}".`}
          </p>
          <p className="mt-1 text-ink-soft">{currentQuestion.explanation}</p>
        </div>
      )}

      {!revealed ? (
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={next}>Skip</button>
          <button
            className="btn-primary flex-1"
            disabled={
              currentQuestion.type === "matching"
                ? Object.keys(matchPairs).length < (currentQuestion.pairs?.length ?? 0)
                : currentQuestion.type === "multiselect"
                  ? multiSelected.length === 0
                  : !selected
            }
            onClick={submit}
          >
            Submit
          </button>
        </div>
      ) : (
        <button className="btn-primary" onClick={next}>
          {((staticQuestions ? index + 1 >= staticQuestions.length : attempts.length >= ADAPTIVE_LENGTH)) ? "See results" : "Next question"}
        </button>
      )}
    </div>
  );
}
