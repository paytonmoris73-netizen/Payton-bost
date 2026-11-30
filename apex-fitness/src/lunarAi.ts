import { EXERCISE_LIBRARY } from "./data";
import { EXERCISE_INFO } from "./exerciseInfo";
import { uid } from "./lib";
import type { Exercise, Level, Workout } from "./types";

/* Lunar AI: deterministic tools that work offline, built on the app's own exercise library. */

export type Focus = "Full body" | "Upper body" | "Lower body" | "Core" | "Cardio";
export type Equipment = "none" | "dumbbells" | "gym";

export const FOCUSES: Focus[] = ["Full body", "Upper body", "Lower body", "Core", "Cardio"];

const FOCUS_GROUPS: Record<Focus, string[]> = {
  "Full body": ["Legs", "Chest", "Back", "Core", "Shoulders", "Cardio", "Arms"],
  "Upper body": ["Chest", "Back", "Shoulders", "Arms", "Chest", "Back", "Core"],
  "Lower body": ["Legs", "Legs", "Core", "Legs", "Cardio", "Legs"],
  Core: ["Core", "Core", "Core", "Cardio", "Core", "Core"],
  Cardio: ["Cardio", "Cardio", "Cardio", "Core", "Cardio", "Cardio", "Cardio", "Cardio"],
};

/** Whether an exercise can be done with the given equipment, from its written guide. */
export function canDo(name: string, equip: Equipment): boolean {
  if (equip === "gym") return true;
  const e = EXERCISE_INFO[name]?.equipment ?? "None";
  if (/\bnone\b/i.test(e)) return true;
  return equip === "dumbbells" && /dumbbell/i.test(e) && !/bench|rack|cable|machine|pull-up/i.test(e);
}

const shuffle = <T,>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

const COMPOUND = new Set(["Legs", "Chest", "Back", "Shoulders"]);

function prescribe(name: string, group: string, timed: boolean, level: Level): Exercise {
  const sets = level === "Beginner" ? 2 : level === "Intermediate" ? 3 : 4;
  if (timed) {
    const seconds = level === "Beginner" ? 30 : level === "Intermediate" ? 40 : 45;
    return { name, sets, seconds, rest: group === "Cardio" ? 20 : 30 };
  }
  const compound = COMPOUND.has(group);
  const reps = group === "Core" ? 15 : level === "Beginner" ? 12 : level === "Intermediate" ? (compound ? 10 : 12) : compound ? 8 : 10;
  const rest = compound ? (level === "Advanced" ? 90 : 60) : 45;
  return { name, sets, reps, rest };
}

const seconds = (e: Exercise) => e.sets * ((e.seconds ?? (e.reps ?? 10) * 3 + 10) + e.rest);

export interface RoutineRequest {
  minutes: number;
  focus: Focus;
  level: Level;
  equipment: Equipment;
}

/** Builds a workout that fits the time, level and equipment. Returns null if nothing suits. */
export function generateWorkout(req: RoutineRequest): Workout | null {
  const budget = req.minutes * 60;
  const pool = new Map<string, typeof EXERCISE_LIBRARY>();
  for (const e of EXERCISE_LIBRARY) {
    if (e.group === "Mobility" || !canDo(e.name, req.equipment)) continue;
    if (req.focus === "Core" && e.group === "Cardio" && !e.timed) continue;
    pool.set(e.group, [...(pool.get(e.group) ?? []), e]);
  }
  for (const [g, list] of pool) pool.set(g, shuffle(list));

  const chosen: Exercise[] = [];
  const used = new Set<string>();
  let total = 0;
  for (const g of FOCUS_GROUPS[req.focus]) {
    const next = pool.get(g)?.find((e) => !used.has(e.name));
    if (!next) continue;
    const ex = prescribe(next.name, g, !!next.timed, req.level);
    if (chosen.length >= 3 && total + seconds(ex) > budget * 1.1) continue;
    used.add(next.name);
    chosen.push(ex);
    total += seconds(ex);
    if (chosen.length >= 10) break;
  }
  if (chosen.length === 0) return null;
  // Short on time: trim sets (down to 2), then exercises (down to 2), until it fits.
  const sum = () => chosen.reduce((n, e) => n + seconds(e), 0);
  while (sum() > budget * 1.15) {
    const biggest = chosen.reduce((a, b) => (b.sets > a.sets ? b : a));
    if (biggest.sets > 2) biggest.sets -= 1;
    else if (chosen.length > 2) chosen.pop();
    else break;
  }
  total = sum();
  const minutes = Math.max(5, Math.round(total / 60));
  return {
    id: `ai-${uid()}`,
    name: `${req.minutes}-min ${req.focus}`,
    category: req.focus === "Cardio" ? "Cardio" : "Strength",
    level: req.level,
    minutes,
    focus: `${req.focus} · built by Lunar AI`,
    kcalPerMin: req.focus === "Cardio" ? 10 : req.focus === "Full body" ? 8 : 6.5,
    exercises: chosen,
    custom: true,
  };
}

/* ---------- exercise lookup, explanations, alternatives ---------- */

const ALIASES: Record<string, string> = {
  pushup: "Push-Ups",
  "push up": "Push-Ups",
  pullup: "Pull-Ups",
  "pull up": "Pull-Ups",
  chinup: "Pull-Ups",
  dips: "Triceps Dips",
  rdl: "Romanian Deadlift",
  squats: "Back Squat",
  squat: "Back Squat",
  lunges: "Walking Lunges",
  lunge: "Walking Lunges",
  curls: "Dumbbell Curl",
  "bicep curl": "Dumbbell Curl",
  "biceps curl": "Dumbbell Curl",
  bench: "Bench Press",
  "shoulder press": "Overhead Press",
  "military press": "Overhead Press",
  rows: "Bent-Over Row",
  row: "Bent-Over Row",
  situps: "Crunches",
  "sit up": "Crunches",
  "sit-up": "Crunches",
  "jumping rope": "Jump Rope",
  running: "Fast Run",
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function findExercise(text: string): string | null {
  const t = ` ${norm(text)} `;
  const hits = EXERCISE_LIBRARY.map((e) => e.name).filter((n) => t.includes(` ${norm(n)} `) || t.includes(` ${norm(n)}s `));
  if (hits.length) return hits.sort((a, b) => b.length - a.length)[0];
  for (const [alias, name] of Object.entries(ALIASES).sort((a, b) => b[0].length - a[0].length)) {
    if (t.includes(` ${alias} `) || t.includes(` ${alias}s `)) return name;
  }
  return null;
}

const VARIATIONS: Record<string, { easier: string; harder: string }> = {
  "Push-Ups": { easier: "Incline Push-Ups with your hands on a bench, or knee push-ups", harder: "Feet-elevated push-ups or a slow 3-second lowering" },
  "Pull-Ups": { easier: "Band-assisted pull-ups, or Lat Pulldown", harder: "Weighted pull-ups or a slow lowering" },
  "Back Squat": { easier: "Goblet Squat with a light dumbbell, or bodyweight squats to a box", harder: "Front Squat or a pause at the bottom" },
  "Bench Press": { easier: "Push-Ups or dumbbell press with lighter weights", harder: "Add a 2-second pause on the chest" },
  "Plank": { easier: "Plank from your knees, or a shorter hold", harder: "Plank with alternating leg lifts" },
  "Burpees": { easier: "Step-back burpees without the jump", harder: "Add a tuck jump or a push-up" },
  "Walking Lunges": { easier: "Static lunges holding a support", harder: "Bulgarian Split Squat" },
  "Triceps Dips": { easier: "Bench dips with bent knees", harder: "Parallel-bar dips with added weight" },
  "Overhead Press": { easier: "Seated dumbbell press with lighter weights", harder: "Push press or a slower tempo" },
  "Deadlift": { easier: "Romanian Deadlift with light dumbbells", harder: "A slower lowering or a deficit" },
  "Crunches": { easier: "Dead bug, arms and legs moving slowly", harder: "Leg Raises or weighted crunches" },
  "Jump Rope": { easier: "High Knees at a walk, or a rope-less skip", harder: "Double-unders or a longer interval" },
};

export interface Alternatives {
  name: string;
  easier?: string;
  harder?: string;
  similar: string[];
}

export function alternativesFor(name: string, equip: Equipment = "gym", max = 4): Alternatives {
  const group = EXERCISE_LIBRARY.find((e) => e.name === name)?.group;
  const similar = EXERCISE_LIBRARY.filter((e) => e.group === group && e.name !== name && canDo(e.name, equip))
    .slice(0, max)
    .map((e) => e.name);
  return { name, ...VARIATIONS[name], similar };
}

export function explainExercise(name: string): string {
  const info = EXERCISE_INFO[name];
  if (!info) return `I don't have a written guide for ${name} yet.`;
  return [`${name} works ${info.muscles.toLowerCase()}. You need: ${info.equipment.toLowerCase()}.`, ...info.steps.map((s, n) => `${n + 1}. ${s}`), `Tip: ${info.tip}`].join("\n");
}

export function describeAlternatives(a: Alternatives): string {
  const lines = [`Options instead of ${a.name}:`];
  if (a.easier) lines.push(`- Easier: ${a.easier}`);
  if (a.harder) lines.push(`- Harder: ${a.harder}`);
  if (a.similar.length) lines.push(`- Similar movements: ${a.similar.join(", ")}`);
  lines.push("If the issue is pain rather than difficulty, skip it and check with a professional.");
  return lines.join("\n");
}

export function describeWorkout(w: Workout): string {
  const lines = w.exercises.map((e) => `- ${e.name}: ${e.sets} × ${e.reps ?? `${e.seconds}s`}`);
  return `I built ${w.name}, about ${w.minutes} minutes at ${w.level.toLowerCase()} level:\n${lines.join("\n")}\nIt's saved in your workouts.`;
}

/* ---------- intent parsing for chat ---------- */

export type Intent =
  | { kind: "generate"; req: RoutineRequest }
  | { kind: "explain"; exercise: string }
  | { kind: "alternatives"; exercise: string };

export function parseIntent(raw: string): Intent | null {
  const t = norm(raw);
  const exercise = findExercise(raw);

  if (exercise && /\b(alternative|instead of|replace|swap|substitut|can t do|cannot do|easier|harder|variation|modif)/.test(t)) {
    return { kind: "alternatives", exercise };
  }
  if (/\b(make|build|create|generate|give me|design|write)\b.*\b(workout|routine|session)\b/.test(t) || /\d+ ?min(ute)?s?\b.*\b(workout|routine)\b/.test(t)) {
    const m = t.match(/(\d{1,3}) ?-? ?min/);
    const minutes = Math.min(60, Math.max(10, m ? Number(m[1]) : 20));
    const focus: Focus = /\bcardio|hiit|run\b/.test(t) ? "Cardio" : /\b(core|abs?)\b/.test(t) ? "Core" : /\b(legs?|lower|glutes?)\b/.test(t) ? "Lower body" : /\b(upper|arms?|chest|back|shoulders?)\b/.test(t) ? "Upper body" : "Full body";
    const level: Level = /\bbeginner|easy|new to\b/.test(t) ? "Beginner" : /\badvanced|hard|intense\b/.test(t) ? "Advanced" : "Intermediate";
    const equipment: Equipment = /\b(no equipment|bodyweight|body weight|at home|home|hotel)\b/.test(t) ? "none" : /\bdumbbells?\b/.test(t) ? "dumbbells" : "gym";
    return { kind: "generate", req: { minutes, focus, level, equipment } };
  }
  if (exercise && /\b(how (do|to|should|can)|explain|form|technique|what is|show me|steps|teach)\b/.test(t)) {
    return { kind: "explain", exercise };
  }
  return null;
}
