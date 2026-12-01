export type Category = "Strength" | "Cardio" | "Mobility";
export type Level = "Beginner" | "Intermediate" | "Advanced";

export interface Exercise {
  name: string;
  sets: number;
  /** Target reps per set (omit for timed exercises). */
  reps?: number;
  /** Target seconds per set (timed exercises). */
  seconds?: number;
  /** Rest after each set, in seconds. */
  rest: number;
}

export interface Workout {
  id: string;
  name: string;
  category: Category;
  level: Level;
  minutes: number;
  focus: string;
  kcalPerMin: number;
  exercises: Exercise[];
  /** True for workouts the user built themselves. */
  custom?: boolean;
}

export interface Lift {
  exercise: string;
  weight: number; // lbs
  reps: number;
}

export interface WorkoutLog {
  id: string;
  workoutId: string;
  name: string;
  date: string; // YYYY-MM-DD (local)
  minutes: number;
  calories: number;
  lifts?: Lift[];
}

export interface Meal {
  id: string;
  name: string;
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Measurement {
  date: string;
  weight: number; // lbs
  bodyFat: number; // %
  muscle: number; // lbs
}

export type Tab = "home" | "workouts" | "nutrition" | "community" | "coach" | "profile";
export type ProfileSection = "progress" | "rewards" | "journal" | "leaderboard" | "premium" | "settings";

export interface JournalEntry {
  id: string;
  date: string; // one per day
  mood: number; // 1-5
  energy: number; // 1-5
  rested: number; // 1-5
  sleepHours?: number;
  note: string;
}

export type ThemeId = "moon" | "ember" | "tide" | "sage" | "rose";
export type TextScale = "normal" | "large" | "xl";
export type WidgetId = "motivation" | "rings" | "challenges" | "week" | "upcoming" | "recent";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Where an assistant reply came from. */
  source?: "ai" | "local" | "tool" | "error";
}

/** A post in the community feed. `author` is a sample-person id or "me". */
export interface Post {
  id: string;
  author: string;
  date: string;
  text: string;
  workout?: { name: string; minutes: number; calories: number };
  /** The log it was shared from, so a session can only be shared once. */
  logId?: string;
  likes?: number;
}

export interface PostComment {
  id: string;
  text: string;
  date: string;
}

export interface MyGroup {
  id: string;
  name: string;
  blurb: string;
}
