/** Daily Challenge: a deterministic pick of 5 real bank questions, stable for the whole day, different the next. No RNG seed means two people can't compare "did you get the same ones" — a date-seeded shuffle fixes that. */
import { QUESTION_BANK } from "./data";
import type { QuizQuestion } from "./types";

export const DAILY_CHALLENGE_SIZE = 5;
export const DAILY_CHALLENGE_TOPIC = "Daily Challenge";

function seededShuffle<T>(arr: T[], seed: string): T[] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickDailyChallenge(mySubjects: string[], dateKey: string): QuizQuestion[] {
  const pool = mySubjects.length ? QUESTION_BANK.filter((q) => mySubjects.includes(q.subjectId ?? "")) : QUESTION_BANK;
  const source = pool.length >= DAILY_CHALLENGE_SIZE ? pool : QUESTION_BANK;
  return seededShuffle(source, dateKey).slice(0, DAILY_CHALLENGE_SIZE);
}
