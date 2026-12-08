/**
 * Spaced repetition scheduling — the SM-2 algorithm (Wozniak, 1987), the same
 * core used by Anki and most flashcard apps. Pure function, no I/O, so it's
 * trivially unit-testable (see tests/srs.test.ts).
 */
import { DAY_MS } from "./lib";
import type { Flashcard } from "./types";

export type Grade = "again" | "hard" | "good" | "easy";

/** SM-2 quality score 0-5 for each grade button. */
const QUALITY: Record<Grade, number> = { again: 1, hard: 3, good: 4, easy: 5 };

export interface SrsState {
  interval: number;
  ease: number;
  reps: number;
}

export function scheduleNext(state: SrsState, grade: Grade): SrsState {
  const q = QUALITY[grade];
  let { interval, ease, reps } = state;

  // Ease factor update (clamped so a bad streak can't go below 1.3).
  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

  if (q < 3) {
    // Forgotten: reset the streak, review again soon (tomorrow).
    return { interval: 1, ease, reps: 0 };
  }

  reps += 1;
  if (reps === 1) interval = 1;
  else if (reps === 2) interval = 3;
  else interval = Math.round(interval * ease);

  return { interval, ease, reps };
}

export function applyGrade(card: Flashcard, grade: Grade, now: number = Date.now()): Flashcard {
  const next = scheduleNext({ interval: card.interval, ease: card.ease, reps: card.reps }, grade);
  return {
    ...card,
    interval: next.interval,
    ease: next.ease,
    reps: next.reps,
    dueAt: now + next.interval * DAY_MS,
    lastResult: grade,
  };
}

export function newCardState(): Pick<Flashcard, "interval" | "ease" | "reps" | "dueAt"> {
  return { interval: 0, ease: 2.5, reps: 0, dueAt: Date.now() };
}

export function isDue(card: Flashcard, now: number = Date.now()): boolean {
  return card.dueAt <= now;
}

/** Human label for how far out a card's next review is — what Home/Planner show. */
export function dueLabel(card: Flashcard, now: number = Date.now()): string {
  const days = Math.round((card.dueAt - now) / DAY_MS);
  if (card.dueAt <= now) return "Due now";
  if (days <= 0) return "Due today";
  if (days === 1) return "Review tomorrow";
  if (days < 7) return `Review in ${days} days`;
  if (days < 14) return "Review next week";
  return `Review in ${Math.round(days / 7)} weeks`;
}
