import { PLANS, type CardBrand, type Payment, type PlanId, type Subscription } from "./payments";
import type { Activity, NutritionGoal, NutritionPlan, PlanGoal, TrainingPlan } from "./premium";
import type { Category, JournalEntry, Level, Lift, Meal, Measurement, MyGroup, Post, PostComment, TextScale, ThemeId, WidgetId, Workout, WorkoutLog } from "./types";

export interface BackupData {
  name: string;
  subscription: Subscription | null;
  payments: Payment[];
  calorieGoal: number;
  proteinGoal: number;
  carbGoal: number;
  fatGoal: number;
  dailyActiveGoal: number;
  logs: WorkoutLog[];
  meals: Meal[];
  measurements: Measurement[];
  water: Record<string, number>;
  customWorkouts: Workout[];
  trainingPlan: TrainingPlan | null;
  nutritionPlan: NutritionPlan | null;
  challenges: Record<string, string>;
  /** Engagement, appearance and community data. Older backups have none of it. */
  journal: JournalEntry[];
  claimed: string[];
  bonusXp: number;
  seenAchievements: string[];
  lastLevelSeen: number;
  theme: ThemeId;
  textScale: TextScale;
  reduceMotion: boolean;
  haptics: boolean;
  voice: boolean;
  widgetOrder: WidgetId[];
  hiddenWidgets: WidgetId[];
  friends: string[];
  likes: string[];
  comments: Record<string, PostComment[]>;
  myPosts: Post[];
  joinedGroups: string[];
  myGroups: MyGroup[];
  commChallenges: Record<string, string>;
}

export function exportBackup(s: BackupData): string {
  const data: BackupData = {
    name: s.name,
    subscription: s.subscription,
    payments: s.payments,
    calorieGoal: s.calorieGoal,
    proteinGoal: s.proteinGoal,
    carbGoal: s.carbGoal,
    fatGoal: s.fatGoal,
    dailyActiveGoal: s.dailyActiveGoal,
    logs: s.logs,
    meals: s.meals,
    measurements: s.measurements,
    water: s.water,
    customWorkouts: s.customWorkouts,
    trainingPlan: s.trainingPlan,
    nutritionPlan: s.nutritionPlan,
    challenges: s.challenges,
    journal: s.journal,
    claimed: s.claimed,
    bonusXp: s.bonusXp,
    seenAchievements: s.seenAchievements,
    lastLevelSeen: s.lastLevelSeen,
    theme: s.theme,
    textScale: s.textScale,
    reduceMotion: s.reduceMotion,
    haptics: s.haptics,
    voice: s.voice,
    widgetOrder: s.widgetOrder,
    hiddenWidgets: s.hiddenWidgets,
    friends: s.friends,
    likes: s.likes,
    comments: s.comments,
    myPosts: s.myPosts,
    joinedGroups: s.joinedGroups,
    myGroups: s.myGroups,
    commChallenges: s.commChallenges,
  };
  return JSON.stringify({ app: "apex-fitness", version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

/* ---------- validation: a backup file is untrusted input ---------- */

const bad = (what: string): never => {
  throw new Error(`This doesn't look like a valid Lunor backup (${what}).`);
};
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, what: string, max = 80): string => (typeof v === "string" && v.length <= max ? v : bad(what));
const num = (v: unknown, what: string, lo = -1e6, hi = 1e6): number =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : bad(what);
const date = (v: unknown, what: string): string => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : bad(what));
const list = (v: unknown, what: string, max: number): unknown[] => (Array.isArray(v) && v.length <= max ? v : bad(what));

const CATEGORIES: Category[] = ["Strength", "Cardio", "Mobility"];
const LEVELS: Level[] = ["Beginner", "Intermediate", "Advanced"];

function lift(v: unknown): Lift {
  if (!isObj(v)) return bad("lift");
  return { exercise: str(v.exercise, "lift name", 200), weight: num(v.weight, "lift weight", 0, 5000), reps: num(v.reps, "lift reps", 0, 1000) };
}

function log(v: unknown): WorkoutLog {
  if (!isObj(v)) return bad("workout log");
  return {
    id: str(v.id, "log id"),
    workoutId: str(v.workoutId, "log workout"),
    name: str(v.name, "log name", 200),
    date: date(v.date, "log date"),
    minutes: num(v.minutes, "log minutes", 0, 100000),
    calories: num(v.calories, "log calories", 0, 1000000),
    ...(v.lifts === undefined ? {} : { lifts: list(v.lifts, "lifts", 500).map(lift) }),
  };
}

function meal(v: unknown): Meal {
  if (!isObj(v)) return bad("meal");
  return {
    id: str(v.id, "meal id"),
    name: str(v.name, "meal name"),
    date: date(v.date, "meal date"),
    calories: num(v.calories, "meal calories", 0, 20000),
    protein: num(v.protein, "meal protein", 0, 2000),
    carbs: num(v.carbs, "meal carbs", 0, 2000),
    fat: num(v.fat, "meal fat", 0, 2000),
  };
}

function measurement(v: unknown): Measurement {
  if (!isObj(v)) return bad("measurement");
  return {
    date: date(v.date, "measurement date"),
    weight: num(v.weight, "weight", 0, 2000),
    bodyFat: num(v.bodyFat, "body fat", 0, 100),
    muscle: num(v.muscle, "muscle", 0, 2000),
  };
}

function workout(v: unknown): Workout {
  if (!isObj(v)) return bad("workout");
  const category = CATEGORIES.find((c) => c === v.category) ?? bad("workout category");
  const level = LEVELS.find((l) => l === v.level) ?? bad("workout level");
  return {
    id: str(v.id, "workout id"),
    name: str(v.name, "workout name", 40),
    category,
    level,
    minutes: num(v.minutes, "workout minutes", 1, 100000),
    focus: str(v.focus, "workout focus", 80),
    kcalPerMin: num(v.kcalPerMin, "workout kcal", 0, 50),
    custom: true,
    exercises: list(v.exercises, "exercises", 30).map((e) => {
      if (!isObj(e)) return bad("exercise");
      return {
        name: str(e.name, "exercise name", 40),
        sets: num(e.sets, "sets", 1, 20),
        rest: num(e.rest, "rest", 0, 600),
        ...(e.reps === undefined ? {} : { reps: num(e.reps, "reps", 1, 1000) }),
        ...(e.seconds === undefined ? {} : { seconds: num(e.seconds, "seconds", 1, 7200) }),
      };
    }),
  };
}

const BRANDS: CardBrand[] = ["Visa", "Mastercard", "Amex", "Discover", "Card"];
const plan = (v: unknown): PlanId => PLANS.find((p) => p.id === v)?.id ?? bad("plan");
const brand = (v: unknown): CardBrand => BRANDS.find((b) => b === v) ?? bad("card brand");
const last4 = (v: unknown): string => (typeof v === "string" && /^\d{4}$/.test(v) ? v : bad("card"));

function subscription(v: unknown): Subscription | null {
  if (v === undefined || v === null) return null;
  if (!isObj(v)) return bad("subscription");
  const status = v.status === "active" || v.status === "canceled" ? v.status : bad("subscription status");
  return { plan: plan(v.plan), status, startedOn: date(v.startedOn, "subscription start"), renewsOn: date(v.renewsOn, "renewal date"), brand: brand(v.brand), last4: last4(v.last4) };
}

function payment(v: unknown): Payment {
  if (!isObj(v)) return bad("payment");
  return { id: str(v.id, "payment id"), date: date(v.date, "payment date"), amount: num(v.amount, "payment amount", 0, 10000), plan: plan(v.plan), brand: brand(v.brand), last4: last4(v.last4) };
}

const pick = <T extends string>(v: unknown, options: readonly T[], what: string): T => options.find((o) => o === v) ?? bad(what);

function trainingPlan(v: unknown): TrainingPlan | null {
  if (v === undefined || v === null) return null;
  if (!isObj(v)) return bad("training plan");
  const schedule = list(v.schedule, "plan schedule", 7);
  if (schedule.length !== 7) bad("plan schedule");
  return {
    goal: pick<PlanGoal>(v.goal, ["strength", "fat-loss", "general"], "plan goal"),
    days: num(v.days, "plan days", 3, 6),
    level: pick<Level>(v.level, LEVELS, "plan level"),
    startedOn: date(v.startedOn, "plan start"),
    schedule: schedule.map((x) => (x === null ? null : str(x, "plan workout", 80))),
  };
}

function nutritionPlan(v: unknown): NutritionPlan | null {
  if (v === undefined || v === null) return null;
  if (!isObj(v)) return bad("nutrition plan");
  return {
    goal: pick<NutritionGoal>(v.goal, ["lose", "maintain", "gain"], "nutrition goal"),
    activity: pick<Activity>(v.activity, ["light", "moderate", "high"], "activity"),
    weight: num(v.weight, "plan weight", 50, 1000),
    calories: num(v.calories, "plan calories", 500, 10000),
    protein: num(v.protein, "plan protein", 0, 1000),
    carbs: num(v.carbs, "plan carbs", 0, 2000),
    fat: num(v.fat, "plan fat", 0, 1000),
  };
}

function challengesIn(v: unknown): Record<string, string> {
  if (v === undefined || v === null) return {};
  if (!isObj(v)) return bad("challenges");
  const out: Record<string, string> = {};
  for (const [k, d] of Object.entries(v)) out[str(k, "challenge id")] = date(d, "challenge start");
  return out;
}

const THEME_IDS: ThemeId[] = ["moon", "ember", "tide", "sage", "rose"];
const WIDGETS: WidgetId[] = ["motivation", "rings", "challenges", "week", "upcoming", "recent"];
const strList = (v: unknown, what: string, max = 500): string[] => (v === undefined ? [] : list(v, what, max).map((x) => str(x, what, 80)));
const bool = (v: unknown, dflt: boolean): boolean => (typeof v === "boolean" ? v : dflt);

function journalEntry(v: unknown): JournalEntry {
  if (!isObj(v)) return bad("journal entry");
  return {
    id: str(v.id, "journal id"),
    date: date(v.date, "journal date"),
    mood: num(v.mood, "mood", 1, 5),
    energy: num(v.energy, "energy", 1, 5),
    rested: num(v.rested, "rested", 1, 5),
    note: str(v.note, "journal note", 500),
    ...(v.sleepHours === undefined ? {} : { sleepHours: num(v.sleepHours, "sleep", 0, 24) }),
  };
}

function post(v: unknown): Post {
  if (!isObj(v)) return bad("post");
  const w = v.workout;
  return {
    id: str(v.id, "post id"),
    author: str(v.author, "post author"),
    date: date(v.date, "post date"),
    text: str(v.text, "post text", 300),
    ...(isObj(w) ? { workout: { name: str(w.name, "post workout", 200), minutes: num(w.minutes, "post minutes", 0, 100000), calories: num(w.calories, "post calories", 0, 1000000) } } : {}),
    ...(typeof v.logId === "string" ? { logId: str(v.logId, "post log", 80) } : {}),
  };
}

function commentsIn(v: unknown): Record<string, PostComment[]> {
  if (v === undefined || v === null) return {};
  if (!isObj(v)) return bad("comments");
  const out: Record<string, PostComment[]> = {};
  for (const [k, arr] of Object.entries(v)) {
    out[str(k, "comment post")] = list(arr, "comments", 100).map((c) => {
      if (!isObj(c)) return bad("comment");
      return { id: str(c.id, "comment id"), text: str(c.text, "comment text", 300), date: date(c.date, "comment date") };
    });
  }
  return out;
}

export function parseBackup(text: string): BackupData {
  if (text.length > 50_000_000) bad("file too large");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return bad("not JSON");
  }
  if (!isObj(raw) || raw.app !== "apex-fitness" || !isObj(raw.data)) return bad("wrong file");
  const d = raw.data;
  const water = isObj(d.water) ? d.water : bad("water");
  const waterOut: Record<string, number> = {};
  for (const [k, v] of Object.entries(water)) waterOut[date(k, "water date")] = num(v, "water", 0, 100);

  return {
    name: str(d.name, "name", 24).trim() || "Athlete",
    // Older backups (before payments) have neither field.
    subscription: subscription(d.subscription),
    payments: d.payments === undefined ? [] : list(d.payments, "payments", 5000).map(payment),
    calorieGoal: num(d.calorieGoal, "calorie goal", 500, 10000),
    proteinGoal: num(d.proteinGoal, "protein goal", 0, 1000),
    carbGoal: num(d.carbGoal, "carb goal", 0, 2000),
    fatGoal: num(d.fatGoal, "fat goal", 0, 1000),
    dailyActiveGoal: num(d.dailyActiveGoal, "active goal", 1, 1000),
    logs: list(d.logs, "logs", 200000).map(log),
    meals: list(d.meals, "meals", 500000).map(meal),
    measurements: list(d.measurements, "measurements", 5000).map(measurement),
    water: waterOut,
    customWorkouts: list(d.customWorkouts, "custom workouts", 5000).map(workout),
    // Older backups (before Premium perks) have none of these.
    trainingPlan: trainingPlan(d.trainingPlan),
    nutritionPlan: nutritionPlan(d.nutritionPlan),
    challenges: challengesIn(d.challenges),
    journal: d.journal === undefined ? [] : list(d.journal, "journal", 20000).map(journalEntry),
    claimed: strList(d.claimed, "claimed challenges", 1000),
    bonusXp: d.bonusXp === undefined ? 0 : num(d.bonusXp, "bonus xp", 0, 1e9),
    seenAchievements: strList(d.seenAchievements, "seen badges", 200),
    lastLevelSeen: d.lastLevelSeen === undefined ? 0 : num(d.lastLevelSeen, "level", 0, 1000),
    theme: THEME_IDS.find((t) => t === d.theme) ?? "moon",
    textScale: (["normal", "large", "xl"] as const).find((t) => t === d.textScale) ?? "normal",
    reduceMotion: bool(d.reduceMotion, false),
    haptics: bool(d.haptics, true),
    voice: bool(d.voice, false),
    widgetOrder: ((): WidgetId[] => {
      const got = strList(d.widgetOrder, "widget order", 20).filter((w): w is WidgetId => (WIDGETS as string[]).includes(w));
      return [...new Set([...got, ...WIDGETS])];
    })(),
    hiddenWidgets: strList(d.hiddenWidgets, "hidden widgets", 20).filter((w): w is WidgetId => (WIDGETS as string[]).includes(w)),
    friends: strList(d.friends, "friends", 100),
    likes: strList(d.likes, "likes", 2000),
    comments: commentsIn(d.comments),
    myPosts: d.myPosts === undefined ? [] : list(d.myPosts, "posts", 1000).map(post),
    joinedGroups: strList(d.joinedGroups, "groups", 100),
    myGroups: d.myGroups === undefined ? [] : list(d.myGroups, "my groups", 100).map((g) => {
      if (!isObj(g)) return bad("group");
      return { id: str(g.id, "group id"), name: str(g.name, "group name", 30), blurb: str(g.blurb, "group blurb", 80) };
    }),
    commChallenges: challengesIn(d.commChallenges),
  };
}
