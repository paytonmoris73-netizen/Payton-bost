export const CATEGORIES = ["personal", "school", "work", "projects", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const REPEATS = ["none", "daily", "weekly", "monthly"] as const;
export type Repeat = (typeof REPEATS)[number];

/** Dates are local calendar dates "YYYY-MM-DD" in the user's chosen time zone. */
export type DateString = string;

export interface Task {
  id: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  dueDate: DateString | null;
  done: boolean;
  completedAt: string | null; // ISO instant
  repeat: Repeat;
  createdAt: string; // ISO instant
  /** For recurring tasks: id of the follow-up task created when this one was completed. */
  spawnedNextId?: string;
  /** True for items added by "Load demo data". Never set on user-created items. */
  demo?: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  location: string;
  date: DateString;
  allDay: boolean;
  /** Minutes after local midnight. Ignored when allDay. */
  start: number;
  end: number;
  category: Category;
  repeat: Repeat;
  repeatUntil: DateString | null;
  demo?: boolean;
}

export type ThemeChoice = "system" | "light" | "dark";

export interface Settings {
  name: string;
  theme: ThemeChoice;
  timeZone: string;
  weekStartsOn: 0 | 1;
  hour12: boolean;
  sidebarCollapsed: boolean;
}

export const SUBJECTS = ["Mathematics", "Science", "English", "History", "Geography", "Languages", "Other"] as const;
export type Subject = (typeof SUBJECTS)[number];

export interface Note {
  id: string;
  title: string;
  body: string;
  folder: string; // "" = no folder
  tags: string[];
  subject: Subject | "";
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  demo?: boolean;
}

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  targetDate: DateString | null;
  milestones: Milestone[];
  taskIds: string[];
  completed: boolean;
  createdAt: string;
  demo?: boolean;
}

export const HABIT_GROUPS = ["morning", "evening", "anytime"] as const;
export type HabitGroup = (typeof HABIT_GROUPS)[number];

export interface Habit {
  id: string;
  title: string;
  group: HabitGroup;
  /** Scheduled weekdays, 0 = Sunday. */
  days: number[];
  paused: boolean;
  /** Dates on which the habit was marked done. */
  completions: DateString[];
  createdAt: string;
  demo?: boolean;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface Deck {
  id: string;
  title: string;
  subject: Subject;
  cards: Flashcard[];
  createdAt: string;
  demo?: boolean;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
}

export interface Quiz {
  id: string;
  title: string;
  subject: Subject;
  questions: QuizQuestion[];
  createdAt: string;
  demo?: boolean;
}

/** A finished flashcard review or quiz attempt. Feeds Insights. */
export interface StudySession {
  id: string;
  at: string; // ISO instant
  kind: "flashcards" | "quiz";
  title: string;
  correct: number;
  total: number;
}

export type HomeworkStatus = "todo" | "doing" | "done";
export interface Homework {
  id: string;
  title: string;
  subject: Subject;
  className: string;
  dueDate: DateString | null;
  status: HomeworkStatus;
  details: string;
  /** Working notes and questions the student wants to remember. */
  workspace: string;
  /** Metadata only: file contents are not stored in this version. */
  attachments: { name: string; size: number; type: string }[];
  taskId: string | null;
  createdAt: string;
  demo?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: string;
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  version: 1;
  tasks: Task[];
  events: CalendarEvent[];
  notes: Note[];
  goals: Goal[];
  habits: Habit[];
  decks: Deck[];
  quizzes: Quiz[];
  sessions: StudySession[];
  homework: Homework[];
  conversations: Conversation[];
  settings: Settings;
}

export type Collection = "notes" | "goals" | "habits" | "decks" | "quizzes" | "sessions" | "homework" | "conversations";

export type TaskInput = Omit<Task, "id" | "createdAt" | "completedAt" | "done" | "demo"> & { done?: boolean };
export type EventInput = Omit<CalendarEvent, "id" | "demo">;
