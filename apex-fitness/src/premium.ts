/*
 * Premium perk logic: training plans, nutrition plans and challenges.
 * Everything here is deterministic and runs on the device; no server is involved.
 */
import { WORKOUTS } from "./data";
import { dayKey, daysAgo } from "./lib";
import type { Level, Meal, WorkoutLog } from "./types";

/* ---------------- Training plans ---------------- */

export type PlanGoal = "strength" | "fat-loss" | "general";

export const GOALS: { id: PlanGoal; label: string; note: string }[] = [
  { id: "strength", label: "Build strength", note: "Heavy compound work, balanced across the week" },
  { id: "fat-loss", label: "Lose fat", note: "Intervals and full-body circuits, with strength to hold muscle" },
  { id: "general", label: "General fitness", note: "A mix of strength, cardio and mobility" },
];

export interface TrainingPlan {
  goal: PlanGoal;
  days: number; // sessions per week, 3-6
  level: Level;
  startedOn: string; // YYYY-MM-DD
  /** Workout id (or null for rest) for each weekday, indexed by Date.getDay(). */
  schedule: (string | null)[];
}

export const PLAN_WEEKS = 4;

const WEEK_INFO = [
  { label: "Foundation", tip: "Learn the movements and keep every set about two reps short of failure." },
  { label: "Build", tip: "Add a little weight or a rep to your main lifts where form stays clean." },
  { label: "Peak", tip: "Your hardest week. Push the main lifts, and protect your sleep." },
  { label: "Deload", tip: "Ease off: use about 80% of your usual weights and focus on recovery." },
];

/** Training weekdays (0 = Sunday) for a given number of sessions, spread to leave rest between them. */
const DAY_SLOTS: Record<number, number[]> = {
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 5, 6],
  6: [1, 2, 3, 4, 5, 6],
};

const SEQUENCES: Record<PlanGoal, string[]> = {
  strength: ["upper-strength", "lower-strength", "push-pull-legs", "full-body-blast", "core-crusher", "run-intervals"],
  "fat-loss": ["hiit-cardio", "full-body-blast", "run-intervals", "lower-strength", "hiit-cardio", "core-crusher"],
  general: ["upper-strength", "run-intervals", "lower-strength", "full-body-blast", "core-crusher", "mobility-flow"],
};

/** Beginners swap the two Advanced sessions for gentler equivalents. */
const BEGINNER_SWAP: Record<string, string> = { "hiit-cardio": "run-intervals", "push-pull-legs": "full-body-blast" };

export function buildTrainingPlan(goal: PlanGoal, days: number, level: Level, today: string): TrainingPlan {
  const n = Math.min(6, Math.max(3, Math.round(days)));
  const slots = DAY_SLOTS[n];
  const schedule: (string | null)[] = Array(7).fill(null);
  slots.forEach((day, i) => {
    let id = SEQUENCES[goal][i % SEQUENCES[goal].length];
    if (level === "Beginner") id = BEGINNER_SWAP[id] ?? id;
    schedule[day] = id;
  });
  return { goal, days: n, level, startedOn: today, schedule };
}

/** Sessions per week over the last 28 days, used to suggest a realistic starting point. */
export function suggestDays(logs: { date: string }[]): number {
  const cutoff = daysAgo(27);
  const recent = logs.filter((l) => l.date >= cutoff).length;
  const perWeek = recent / 4;
  return Math.min(6, Math.max(3, Math.round(perWeek) + 1));
}

const daysBetween = (a: string, b: string): number =>
  Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86_400_000);

export interface PlanWeek {
  /** 1-based week of the plan, or PLAN_WEEKS + 1 once it has finished. */
  week: number;
  done: boolean;
  label: string;
  tip: string;
}

export function planWeek(plan: TrainingPlan, today: string): PlanWeek {
  const week = Math.max(0, Math.floor(daysBetween(plan.startedOn, today) / 7)) + 1;
  if (week > PLAN_WEEKS) return { week, done: true, label: "Complete", tip: "You finished the plan. Build a new one to keep progressing." };
  return { week, done: false, ...WEEK_INFO[week - 1] };
}

/** The workout the plan schedules for `today`, or null on a rest day. */
export function planSlot(plan: TrainingPlan, today: string): string | null {
  return plan.schedule[new Date(`${today}T00:00:00`).getDay()];
}

/* ---------------- Nutrition plans ---------------- */

export type NutritionGoal = "lose" | "maintain" | "gain";
export type Activity = "light" | "moderate" | "high";

export const NUTRITION_GOALS: { id: NutritionGoal; label: string }[] = [
  { id: "lose", label: "Lose fat" },
  { id: "maintain", label: "Maintain" },
  { id: "gain", label: "Build muscle" },
];
export const ACTIVITIES: { id: Activity; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "moderate", label: "Moderate" },
  { id: "high", label: "High" },
];

export interface NutritionPlan {
  goal: NutritionGoal;
  activity: Activity;
  weight: number; // lbs
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** Rough maintenance calories per pound of body weight. An estimate, not a measurement. */
const KCAL_PER_LB: Record<Activity, number> = { light: 13, moderate: 14.5, high: 16 };
const GOAL_DELTA: Record<NutritionGoal, number> = { lose: -450, maintain: 0, gain: 300 };
export const MIN_CALORIES = 1200;

export function buildNutritionPlan(goal: NutritionGoal, activity: Activity, weight: number): NutritionPlan {
  const w = Math.min(500, Math.max(80, Math.round(weight)));
  const calories = Math.max(MIN_CALORIES, Math.round((w * KCAL_PER_LB[activity] + GOAL_DELTA[goal]) / 10) * 10);
  const protein = Math.round(w * (goal === "lose" ? 1 : 0.85));
  const fat = Math.round((calories * 0.27) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { goal, activity, weight: w, calories, protein, carbs, fat };
}

export interface MealSlot {
  name: string;
  share: number;
  calories: number;
  protein: number;
  /** A preset from the app's meal list that lands closest to this slot's calories. */
  suggestion: string;
}

const SLOTS: { name: string; share: number }[] = [
  { name: "Breakfast", share: 0.25 },
  { name: "Lunch", share: 0.3 },
  { name: "Dinner", share: 0.3 },
  { name: "Snacks", share: 0.15 },
];

export function mealSlots(p: NutritionPlan, presets: Omit<Meal, "id" | "date">[]): MealSlot[] {
  return SLOTS.map((s) => {
    const calories = Math.round(p.calories * s.share);
    const best = [...presets].sort((a, b) => Math.abs(a.calories - calories) - Math.abs(b.calories - calories))[0];
    return { ...s, calories, protein: Math.round(p.protein * s.share), suggestion: best?.name ?? "" };
  });
}

/* ---------------- Challenges ---------------- */

export type ChallengeMetric = "workouts" | "strength" | "minutes" | "water" | "protein";

export interface Challenge {
  id: string;
  name: string;
  blurb: string;
  metric: ChallengeMetric;
  target: number;
  days: number; // window from the day you join
  unit: string;
}

export const CHALLENGES: Challenge[] = [
  { id: "consistency", name: "30-Day Consistency", blurb: "Train 16 times in 30 days.", metric: "workouts", target: 16, days: 30, unit: "sessions" },
  { id: "iron-week", name: "Iron Week", blurb: "Complete 4 strength sessions in 7 days.", metric: "strength", target: 4, days: 7, unit: "strength sessions" },
  { id: "minutes-club", name: "300 Minute Club", blurb: "Log 300 active minutes in 14 days.", metric: "minutes", target: 300, days: 14, unit: "minutes" },
  { id: "hydration", name: "Hydration Run", blurb: "Hit your water goal on 7 of 14 days.", metric: "water", target: 7, days: 14, unit: "days" },
  { id: "protein", name: "Protein Run", blurb: "Hit your protein goal on 7 of 14 days.", metric: "protein", target: 7, days: 14, unit: "days" },
];

export interface ChallengeData {
  logs: WorkoutLog[];
  meals: Meal[];
  water: Record<string, number>;
  proteinGoal: number;
  waterGoal: number;
  /** Maps a workout id to its category (custom workouts included). */
  categoryOf: (workoutId: string) => string | undefined;
}

export interface ChallengeStatus {
  progress: number;
  target: number;
  complete: boolean;
  /** Days left in the window (0 once it has ended). */
  daysLeft: number;
  ended: boolean;
}

const addDays = (iso: string, n: number): string => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

export function challengeStatus(c: Challenge, startedOn: string, today: string, d: ChallengeData): ChallengeStatus {
  const lastDay = addDays(startedOn, c.days - 1);
  const inWindow = (date: string) => date >= startedOn && date <= lastDay;

  let progress = 0;
  if (c.metric === "workouts") progress = d.logs.filter((l) => inWindow(l.date)).length;
  else if (c.metric === "strength") progress = d.logs.filter((l) => inWindow(l.date) && d.categoryOf(l.workoutId) === "Strength").length;
  else if (c.metric === "minutes") progress = d.logs.filter((l) => inWindow(l.date)).reduce((s, l) => s + l.minutes, 0);
  else if (c.metric === "water") progress = Object.entries(d.water).filter(([k, v]) => inWindow(k) && v >= d.waterGoal).length;
  else {
    const byDay = new Map<string, number>();
    for (const m of d.meals) if (inWindow(m.date)) byDay.set(m.date, (byDay.get(m.date) ?? 0) + m.protein);
    progress = [...byDay.values()].filter((p) => d.proteinGoal > 0 && p >= d.proteinGoal).length;
  }

  const ended = today > lastDay;
  const daysLeft = ended ? 0 : daysBetween(today, lastDay) + 1;
  return { progress, target: c.target, complete: progress >= c.target, daysLeft, ended };
}

export const categoryOfBuiltIn = (id: string): string | undefined => WORKOUTS.find((w) => w.id === id)?.category;

/* ---------------- Priority support ---------------- */

export const SUPPORT_EMAIL: string = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) ?? "";

export function supportMailto(topic: string, message: string, name: string): string {
  const subject = `[Priority] ${topic}`;
  const body = `${message}\n\n—\nFrom: ${name}\nPlan: Lunor Premium`;
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
