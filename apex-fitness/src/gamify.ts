import { daysAgo, dayKey } from "./lib";
import type { JournalEntry, Meal, WorkoutLog } from "./types";

/* ---------- XP and levels ---------- */

/** XP for one session: 100 for showing up plus 5 per active minute. */
export const xpForLog = (l: { minutes: number }): number => 100 + l.minutes * 5;

export const totalXp = (logs: { minutes: number }[], bonusXp: number): number => logs.reduce((s, l) => s + xpForLog(l), 0) + bonusXp;

const xpAtLevel = (level: number): number => 250 * (level - 1) ** 2;

export const MOON_PHASES = ["New Moon", "Crescent", "First Quarter", "Gibbous", "Full Moon", "Supermoon"];

export function levelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 250)) + 1;
  const floor = xpAtLevel(level);
  const next = xpAtLevel(level + 1);
  return {
    level,
    title: MOON_PHASES[Math.min(level, MOON_PHASES.length) - 1],
    into: xp - floor,
    need: next - floor,
    pct: Math.min(100, Math.round(((xp - floor) / (next - floor)) * 100)),
  };
}

/* ---------- Streaks ---------- */

export function longestStreak(dates: string[]): number {
  const days = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const d of days) {
    if (prev) {
      const gap = dayNumber(d) - dayNumber(prev);
      run = gap === 1 ? run + 1 : 1;
    } else run = 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Distinct training days in the last `n` days (today included). */
export const trainedDays = (logs: { date: string }[], n: number): number => {
  const cutoff = daysAgo(n - 1);
  return new Set(logs.filter((l) => l.date >= cutoff).map((l) => l.date)).size;
};

/* ---------- Achievements ---------- */

export interface AchCtx {
  logs: WorkoutLog[];
  meals: Meal[];
  journal: JournalEntry[];
  water: Record<string, number>;
  customCount: number;
  measurementCount: number;
  level: number;
}

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  icon: string;
  /** Current and target value, so locked badges can show progress. */
  progress: (c: AchCtx) => [number, number];
}

const sessions = (c: AchCtx) => c.logs.length;
const minutes = (c: AchCtx) => c.logs.reduce((s, l) => s + l.minutes, 0);
const heaviest = (c: AchCtx) => Math.max(0, ...c.logs.flatMap((l) => (l.lifts ?? []).map((x) => x.weight)));

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-session", name: "First Light", desc: "Complete your first session", icon: "flame", progress: (c) => [sessions(c), 1] },
  { id: "five-sessions", name: "Finding Rhythm", desc: "Complete 5 sessions", icon: "dumbbell", progress: (c) => [sessions(c), 5] },
  { id: "twenty-five", name: "Regular", desc: "Complete 25 sessions", icon: "trophy", progress: (c) => [sessions(c), 25] },
  { id: "streak-3", name: "Three Nights Running", desc: "Train 3 days in a row", icon: "flame", progress: (c) => [longestStreak(c.logs.map((l) => l.date)), 3] },
  { id: "streak-7", name: "Full Cycle", desc: "Train 7 days in a row", icon: "flame", progress: (c) => [longestStreak(c.logs.map((l) => l.date)), 7] },
  { id: "hour", name: "The First Hour", desc: "60 active minutes in total", icon: "clock", progress: (c) => [minutes(c), 60] },
  { id: "ten-hours", name: "Deep Night", desc: "10 active hours in total", icon: "clock", progress: (c) => [Math.floor(minutes(c) / 60), 10] },
  { id: "burn", name: "Ember", desc: "Burn 5,000 kcal in total", icon: "flame", progress: (c) => [c.logs.reduce((s, l) => s + l.calories, 0), 5000] },
  { id: "builder", name: "Architect", desc: "Build your own workout", icon: "plus", progress: (c) => [c.customCount, 1] },
  { id: "first-lift", name: "On the Record", desc: "Log the weight on a lift", icon: "target", progress: (c) => [c.logs.some((l) => l.lifts?.length) ? 1 : 0, 1] },
  { id: "heavy", name: "Triple Digits", desc: "Lift 100 lbs or more", icon: "dumbbell", progress: (c) => [heaviest(c), 100] },
  { id: "first-meal", name: "Fuelled", desc: "Log your first meal", icon: "apple", progress: (c) => [c.meals.length, 1] },
  { id: "hydrated", name: "Well Watered", desc: "Reach 8 glasses in a day", icon: "target", progress: (c) => [Math.max(0, ...Object.values(c.water)), 8] },
  { id: "checkin", name: "Checking In", desc: "Write your first check-in", icon: "message", progress: (c) => [c.journal.length, 1] },
  { id: "checkin-7", name: "Reflective", desc: "Write 7 check-ins", icon: "message", progress: (c) => [c.journal.length, 7] },
  { id: "measured", name: "Taking Stock", desc: "Log body measurements", icon: "trend", progress: (c) => [c.measurementCount, 1] },
  { id: "level-5", name: "Full Moon", desc: "Reach level 5", icon: "trophy", progress: (c) => [c.level, 5] },
];

export const isUnlocked = (a: Achievement, c: AchCtx): boolean => {
  const [v, max] = a.progress(c);
  return v >= max;
};

/* ---------- Daily motivation ---------- */

const QUOTES = [
  "Showing up quietly beats starting loudly.",
  "You don't need a perfect session. You need a session.",
  "Strength is built in the repetitions nobody sees.",
  "Rest is part of the plan, not a break from it.",
  "Ten honest minutes still count.",
  "Train the body you'll want next year.",
  "Progress is rarely dramatic. Keep stacking days.",
  "Move because it feels good to be someone who does.",
  "Today's effort is tomorrow's baseline.",
  "Consistency is a kindness to your future self.",
  "Slow reps, steady breath, clear head.",
  "Start with the warm-up. The rest follows.",
  "Compare yourself only with last week's you.",
  "A short walk is still a win.",
];

/** Whole days since 1970-01-01 for a local date key, independent of the viewer's time zone. */
export const dayNumber = (key = dayKey()): number => {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};
export const quoteForToday = (key = dayKey()): string => QUOTES[dayNumber(key) % QUOTES.length];

/* ---------- Challenges ---------- */

export interface ChallengeCtx {
  today: string;
  logs: WorkoutLog[];
  meals: Meal[];
  journal: JournalEntry[];
  water: Record<string, number>;
}

export interface Challenge {
  id: string;
  title: string;
  xp: number;
  /** Progress as [value, target]. */
  progress: (c: ChallengeCtx) => [number, number];
}

const todayLogs = (c: ChallengeCtx) => c.logs.filter((l) => l.date === c.today);

const DAILY: Challenge[] = [
  { id: "move20", title: "Be active for 20 minutes", xp: 30, progress: (c) => [todayLogs(c).reduce((s, l) => s + l.minutes, 0), 20] },
  { id: "session", title: "Complete a workout", xp: 40, progress: (c) => [todayLogs(c).length, 1] },
  { id: "fuel", title: "Log a meal", xp: 20, progress: (c) => [c.meals.filter((m) => m.date === c.today).length, 1] },
  { id: "water6", title: "Drink 6 glasses of water", xp: 25, progress: (c) => [c.water[c.today] ?? 0, 6] },
  { id: "checkin", title: "Do a wellness check-in", xp: 20, progress: (c) => [c.journal.some((j) => j.date === c.today) ? 1 : 0, 1] },
];

const WEEKLY: Challenge[] = [
  { id: "days4", title: "Train on 4 different days", xp: 150, progress: (c) => [trainedDays(c.logs, 7), 4] },
  { id: "min120", title: "Log 120 active minutes", xp: 150, progress: (c) => [c.logs.filter((l) => l.date >= daysAgo(6)).reduce((s, l) => s + l.minutes, 0), 120] },
  { id: "meals5", title: "Log meals on 5 days", xp: 120, progress: (c) => [new Set(c.meals.filter((m) => m.date >= daysAgo(6)).map((m) => m.date)).size, 5] },
];

export const dailyChallenges = (today: string): { key: string; c: Challenge }[] => {
  const n = dayNumber(today);
  return [0, 1, 2].map((i) => {
    const c = DAILY[(n + i) % DAILY.length];
    return { key: `d:${today}:${c.id}`, c };
  });
};

/** Weekly challenges run Monday to Sunday; the key changes each week. */
export const weeklyChallenge = (today: string): { key: string; c: Challenge } => {
  const week = Math.floor((dayNumber(today) + 3) / 7); // weeks start on Monday
  const c = WEEKLY[week % WEEKLY.length];
  return { key: `w:${week}:${c.id}`, c };
};

/* ---------- Weekly recap ---------- */

export function weeklyRecap(logs: WorkoutLog[], journal: JournalEntry[]): string[] {
  const from = daysAgo(6);
  const prevFrom = daysAgo(13);
  const week = logs.filter((l) => l.date >= from);
  const prev = logs.filter((l) => l.date >= prevFrom && l.date < from);
  if (week.length === 0) {
    return prev.length
      ? [`No sessions in the last 7 days, after ${prev.length} the week before.`, "A short, easy session is a good way back in."]
      : ["No sessions in the last 7 days yet.", "Start with something short. Ten minutes counts."];
  }
  const min = week.reduce((s, l) => s + l.minutes, 0);
  const kcal = week.reduce((s, l) => s + l.calories, 0);
  const counts = new Map<string, number>();
  week.forEach((l) => counts.set(l.name, (counts.get(l.name) ?? 0) + 1));
  const fav = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const out = [
    `${week.length} session${week.length === 1 ? "" : "s"} on ${trainedDays(logs, 7)} day${trainedDays(logs, 7) === 1 ? "" : "s"}, ${min} active minutes, ${kcal.toLocaleString()} kcal.`,
    `Most frequent: ${fav}.`,
  ];
  if (prev.length) {
    const diff = min - prev.reduce((s, l) => s + l.minutes, 0);
    out.push(diff === 0 ? "Same active time as the week before." : `${Math.abs(diff)} ${diff > 0 ? "more" : "fewer"} active minutes than the week before.`);
  }
  const moods = journal.filter((j) => j.date >= from);
  if (moods.length) {
    const avg = moods.reduce((s, j) => s + j.mood, 0) / moods.length;
    out.push(`Average mood in check-ins: ${avg.toFixed(1)} of 5.`);
  }
  return out;
}
