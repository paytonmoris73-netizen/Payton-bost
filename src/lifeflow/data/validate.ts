import { isDateString, isValidTimeZone, browserTimeZone } from "../lib/dates";
import {
  CATEGORIES,
  PRIORITIES,
  REPEATS,
  type AppData,
  type CalendarEvent,
  type Category,
  type Priority,
  type Repeat,
  type Settings,
  type Task,
  type ThemeChoice,
} from "./types";

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 5000) => (typeof v === "string" ? v.slice(0, max) : null);
const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : fallback;

export function defaultSettings(): Settings {
  return { name: "", theme: "system", timeZone: browserTimeZone(), weekStartsOn: 1, hour12: true, sidebarCollapsed: false };
}

export function emptyData(): AppData {
  return { version: 1, tasks: [], events: [], settings: defaultSettings() };
}

function parseTask(v: unknown): Task | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 300);
  if (!id || !title?.trim()) return null;
  const due = v.dueDate === null || v.dueDate === undefined ? null : isDateString(v.dueDate) ? v.dueDate : null;
  const task: Task = {
    id,
    title,
    description: str(v.description) ?? "",
    category: oneOf<Category>(CATEGORIES, v.category, "other"),
    priority: oneOf<Priority>(PRIORITIES, v.priority, "medium"),
    dueDate: due,
    done: v.done === true,
    completedAt: v.done === true ? (str(v.completedAt, 40) ?? null) : null,
    repeat: oneOf<Repeat>(REPEATS, v.repeat, "none"),
    createdAt: str(v.createdAt, 40) ?? new Date().toISOString(),
  };
  if (typeof v.spawnedNextId === "string") task.spawnedNextId = v.spawnedNextId;
  if (v.demo === true) task.demo = true;
  return task;
}

function parseEvent(v: unknown): CalendarEvent | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 300);
  if (!id || !title?.trim() || !isDateString(v.date)) return null;
  const allDay = v.allDay === true;
  const start = typeof v.start === "number" && v.start >= 0 && v.start < 1440 ? Math.floor(v.start) : 540;
  const end = typeof v.end === "number" && v.end > start && v.end <= 1440 ? Math.floor(v.end) : Math.min(start + 60, 1440);
  const ev: CalendarEvent = {
    id,
    title,
    description: str(v.description) ?? "",
    location: str(v.location, 300) ?? "",
    date: v.date,
    allDay,
    start,
    end,
    category: oneOf<Category>(CATEGORIES, v.category, "other"),
    repeat: oneOf<Repeat>(REPEATS, v.repeat, "none"),
    repeatUntil: isDateString(v.repeatUntil) ? v.repeatUntil : null,
  };
  if (v.demo === true) ev.demo = true;
  return ev;
}

function parseSettings(v: unknown): Settings {
  const d = defaultSettings();
  if (!isRec(v)) return d;
  return {
    name: str(v.name, 80) ?? d.name,
    theme: oneOf<ThemeChoice>(["system", "light", "dark"], v.theme, d.theme),
    timeZone: typeof v.timeZone === "string" && isValidTimeZone(v.timeZone) ? v.timeZone : d.timeZone,
    weekStartsOn: v.weekStartsOn === 0 ? 0 : 1,
    hour12: v.hour12 !== false,
    sidebarCollapsed: v.sidebarCollapsed === true,
  };
}

/** Parses untrusted stored JSON into a well-formed AppData, dropping invalid records. */
export function parseAppData(raw: unknown): AppData {
  if (!isRec(raw)) return emptyData();
  return {
    version: 1,
    tasks: Array.isArray(raw.tasks) ? raw.tasks.map(parseTask).filter((t): t is Task => t !== null) : [],
    events: Array.isArray(raw.events) ? raw.events.map(parseEvent).filter((e): e is CalendarEvent => e !== null) : [],
    settings: parseSettings(raw.settings),
  };
}
