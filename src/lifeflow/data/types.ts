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

export interface AppData {
  version: 1;
  tasks: Task[];
  events: CalendarEvent[];
  settings: Settings;
}

export type TaskInput = Omit<Task, "id" | "createdAt" | "completedAt" | "done" | "demo"> & { done?: boolean };
export type EventInput = Omit<CalendarEvent, "id" | "demo">;
