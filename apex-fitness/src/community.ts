import { daysAgo } from "./lib";
import type { Post, WorkoutLog } from "./types";

/* The community is a local preview. The people, posts and groups below are sample content
   that ships with the app. Real friends need accounts and a server, which Lunor doesn't have. */

export interface Person {
  id: string;
  name: string;
  level: number;
  streak: number;
  /** Points this week, same scale as the leaderboard (100 per session + 5 per minute). */
  weekPts: number;
  bio: string;
}

export const PEOPLE: Person[] = [
  { id: "maya", name: "Maya R.", level: 6, streak: 12, weekPts: 1420, bio: "Early runs, late stretches." },
  { id: "jordan", name: "Jordan K.", level: 4, streak: 5, weekPts: 980, bio: "Building a bigger squat." },
  { id: "sam", name: "Sam T.", level: 3, streak: 3, weekPts: 760, bio: "Three sessions a week, no more." },
  { id: "priya", name: "Priya N.", level: 5, streak: 9, weekPts: 1210, bio: "Mobility first, lifting second." },
  { id: "leo", name: "Leo B.", level: 2, streak: 2, weekPts: 540, bio: "Just getting started." },
  { id: "ana", name: "Ana G.", level: 7, streak: 21, weekPts: 1630, bio: "Consistency over intensity." },
  { id: "dev", name: "Dev P.", level: 4, streak: 6, weekPts: 1010, bio: "Cardio on weekdays." },
  { id: "chloe", name: "Chloe W.", level: 3, streak: 4, weekPts: 690, bio: "Home workouts only." },
];

export const personById = (id: string): Person | undefined => PEOPLE.find((p) => p.id === id);

interface Seed {
  p: string;
  off: number;
  name: string;
  min: number;
  note: string;
  likes: number;
}

const SEEDS: Seed[] = [
  { p: "maya", off: 0, name: "HIIT Cardio", min: 20, note: "Short and sharp before work.", likes: 4 },
  { p: "ana", off: 0, name: "Mobility Flow", min: 15, note: "Day 21. Easy day, still showed up.", likes: 7 },
  { p: "jordan", off: 1, name: "Lower Body Strength", min: 30, note: "New squat best, finally.", likes: 5 },
  { p: "priya", off: 1, name: "Mobility Flow", min: 15, note: "Hips feel much better this week.", likes: 3 },
  { p: "dev", off: 2, name: "HIIT Cardio", min: 20, note: "Legs are cooked.", likes: 2 },
  { p: "sam", off: 2, name: "Full Body Blast", min: 30, note: "Session two of three this week.", likes: 3 },
  { p: "chloe", off: 3, name: "Core Crusher", min: 15, note: "No equipment, living room.", likes: 2 },
  { p: "leo", off: 3, name: "Full Body Blast", min: 30, note: "Hard, but I finished it.", likes: 6 },
  { p: "maya", off: 4, name: "Upper Body Strength", min: 40, note: "Pull-ups are finally moving.", likes: 4 },
  { p: "ana", off: 5, name: "Lower Body Strength", min: 30, note: "Heavy day.", likes: 5 },
];

/** Sample posts dated relative to today, so the feed always looks current. */
export const samplePosts = (today = daysAgo(0)): Post[] =>
  SEEDS.map((s, i) => {
    const d = new Date(`${today}T00:00:00`);
    d.setDate(d.getDate() - s.off);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { id: `s${i}`, author: s.p, date, text: s.note, workout: { name: s.name, minutes: s.min, calories: s.min * 8 }, likes: s.likes };
  });

export const postFromLog = (log: WorkoutLog, note: string): Omit<Post, "id"> => ({
  author: "me",
  date: log.date,
  text: note.trim().slice(0, 200),
  workout: { name: log.name, minutes: log.minutes, calories: log.calories },
  logId: log.id,
});

export const shareText = (log: { name: string; minutes: number; calories: number }): string =>
  `I finished ${log.name} on Lunor: ${log.minutes} min, ${log.calories} kcal.`;

/* ---------- groups ---------- */

export interface Group {
  id: string;
  name: string;
  blurb: string;
  members: string[];
}

export const GROUPS: Group[] = [
  { id: "early", name: "Early Risers", blurb: "Train before the day starts.", members: ["maya", "dev", "ana"] },
  { id: "lift", name: "Lift Club", blurb: "Strength sessions and personal bests.", members: ["jordan", "sam", "leo"] },
  { id: "gentle", name: "Gentle Movement", blurb: "Mobility, recovery and easy days.", members: ["priya", "chloe", "ana"] },
];

/* ---------- community challenges ---------- */

export interface CommChallenge {
  id: string;
  title: string;
  desc: string;
  days: number;
  unit: "minutes" | "sessions";
  /** Your personal target. */
  goal: number;
  /** What the sample members have logged so far, so the shared bar has something to fill. */
  sample: number;
  shared: number;
}

export const COMM_CHALLENGES: CommChallenge[] = [
  { id: "c-minutes", title: "Move 150 minutes", desc: "A week of steady movement.", days: 7, unit: "minutes", goal: 150, sample: 520, shared: 1500 },
  { id: "c-sessions", title: "Four sessions", desc: "Train four times in seven days.", days: 7, unit: "sessions", goal: 4, sample: 11, shared: 40 },
  { id: "c-month", title: "30-day habit", desc: "At least 12 sessions in 30 days.", days: 30, unit: "sessions", goal: 12, sample: 38, shared: 120 },
];

const addDays = (key: string, n: number): string => {
  const d = new Date(`${key}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function challengeProgress(c: CommChallenge, start: string, logs: { date: string; minutes: number }[], today: string) {
  const end = addDays(start, c.days - 1);
  const mine = logs.filter((l) => l.date >= start && l.date <= end);
  const value = c.unit === "minutes" ? mine.reduce((s, l) => s + l.minutes, 0) : mine.length;
  const left = Math.max(0, Math.round((new Date(`${end}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86_400_000) + 1);
  return { value, end, ended: today > end, daysLeft: today > end ? 0 : left };
}
