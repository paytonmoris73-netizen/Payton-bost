/** XP, levels and streaks — pure functions over the stats the rest of the app already tracks honestly. */
import { DAY_MS, startOfDay } from "./lib";

export function xpForLevel(level: number): number {
  // Each level costs a bit more than the last (100, 220, 360, 520, ...).
  return 100 * level + 20 * level * (level - 1);
}

export function levelFromXp(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level++;
  }
  return { level, into: xp, need: xpForLevel(level) };
}

export const XP = {
  quizQuestion: 4,
  quizCorrect: 8,
  flashcardReview: 3,
  focusSessionMinute: 2,
  tutorTurn: 2,
  noteCreated: 5,
  topicMastered: 40,
  lessonCompleted: 10,
};

/**
 * Streak counter: given the sorted-ascending list of epoch-ms days the learner
 * was active, and "now", returns the current streak length. A missed day before
 * today breaks it; today itself not yet logged does not (so Home can still show
 * "7 day streak — study today to keep it").
 */
export function computeStreak(activeDays: number[], now: number = Date.now()): number {
  const set = new Set(activeDays.map((t) => startOfDay(t)));
  const today = startOfDay(now);
  let cursor = set.has(today) ? today : today - DAY_MS;
  if (!set.has(cursor)) return set.has(today) ? 1 : 0;
  let streak = 0;
  while (set.has(cursor)) {
    streak++;
    cursor -= DAY_MS;
  }
  return streak;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  check: (s: Stats) => boolean;
}

export interface Stats {
  quizzesCompleted: number;
  questionsAnswered: number;
  cardsReviewed: number;
  streak: number;
  topicsMastered: number;
  focusMinutes: number;
  notesCreated: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-quiz", name: "First Quiz", description: "Complete your first quiz.", icon: "✅", check: (s) => s.quizzesCompleted >= 1 },
  { id: "hundred-questions", name: "Century", description: "Answer 100 questions.", icon: "💯", check: (s) => s.questionsAnswered >= 100 },
  { id: "streak-7", name: "7-Day Streak", description: "Study 7 days in a row.", icon: "🔥", check: (s) => s.streak >= 7 },
  { id: "streak-30", name: "Unstoppable", description: "Study 30 days in a row.", icon: "🏆", check: (s) => s.streak >= 30 },
  { id: "ten-topics", name: "10 Topics Mastered", description: "Reach mastery in 10 topics.", icon: "🧠", check: (s) => s.topicsMastered >= 10 },
  { id: "card-master", name: "Card Shark", description: "Review 200 flashcards.", icon: "🃏", check: (s) => s.cardsReviewed >= 200 },
  { id: "focused", name: "Deep Focus", description: "Log 5 hours in Focus Mode.", icon: "⏱️", check: (s) => s.focusMinutes >= 300 },
  { id: "note-taker", name: "Note Taker", description: "Create 20 notes.", icon: "📝", check: (s) => s.notesCreated >= 20 },
];
