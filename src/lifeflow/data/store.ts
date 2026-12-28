import { useSyncExternalStore } from "react";
import { addDays, addMonths, todayIn } from "../lib/dates";
import { buildDemoData } from "./demo";
import { emptyData, parseAppData } from "./validate";
import type { AppData, CalendarEvent, EventInput, Settings, Task, TaskInput } from "./types";

/**
 * The single data layer for every screen. State lives in memory, is persisted to
 * localStorage (the "local development mode" the brief asks for) and is shared
 * across tabs. A server-backed implementation can replace `load`/`persist`
 * without touching any screen.
 */
export const STORAGE_KEY = "lifeflow:v1";

let state: AppData = load();
let storageError: string | null = null;
const listeners = new Set<() => void>();

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseAppData(JSON.parse(raw)) : emptyData();
  } catch {
    return emptyData();
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageError = null;
  } catch {
    storageError = "Your changes could not be saved in this browser (storage is full or blocked). They will be lost when you close the tab.";
  }
}

function commit(next: AppData) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      state = load();
      listeners.forEach((l) => l());
    }
  });
}

export const useData = () => useSyncExternalStore(subscribe, () => state);
export const useStorageError = () => useSyncExternalStore(subscribe, () => storageError);

const newId = () => crypto.randomUUID();

function nextDue(task: Task): string | null {
  if (!task.dueDate) return null;
  if (task.repeat === "daily") return addDays(task.dueDate, 1);
  if (task.repeat === "weekly") return addDays(task.dueDate, 7);
  if (task.repeat === "monthly") return addMonths(task.dueDate, 1);
  return null;
}

export const actions = {
  addTask(input: TaskInput): Task {
    const task: Task = {
      ...input,
      id: newId(),
      done: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
    };
    commit({ ...state, tasks: [task, ...state.tasks] });
    return task;
  },

  updateTask(id: string, patch: Partial<TaskInput>) {
    commit({ ...state, tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  },

  deleteTask(id: string) {
    commit({ ...state, tasks: state.tasks.filter((t) => t.id !== id) });
  },

  /** Completing a recurring task creates its next occurrence; un-completing removes it if untouched. */
  toggleTask(id: string) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    if (!task.done) {
      const due = nextDue(task);
      const spawned: Task | null = due
        ? { ...task, id: newId(), dueDate: due, done: false, completedAt: null, createdAt: new Date().toISOString(), spawnedNextId: undefined }
        : null;
      const completed: Task = { ...task, done: true, completedAt: new Date().toISOString(), spawnedNextId: spawned?.id };
      commit({
        ...state,
        tasks: [...(spawned ? [spawned] : []), ...state.tasks.map((t) => (t.id === id ? completed : t))],
      });
    } else {
      const spawnedId = task.spawnedNextId;
      const spawned = spawnedId ? state.tasks.find((t) => t.id === spawnedId) : undefined;
      const remove = spawned && !spawned.done ? spawned.id : null;
      commit({
        ...state,
        tasks: state.tasks
          .filter((t) => t.id !== remove)
          .map((t) => (t.id === id ? { ...t, done: false, completedAt: null, spawnedNextId: remove ? undefined : t.spawnedNextId } : t)),
      });
    }
  },

  addEvent(input: EventInput): CalendarEvent {
    const event: CalendarEvent = { ...input, id: newId() };
    commit({ ...state, events: [...state.events, event] });
    return event;
  },

  updateEvent(id: string, patch: Partial<EventInput>) {
    commit({ ...state, events: state.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  },

  deleteEvent(id: string) {
    commit({ ...state, events: state.events.filter((e) => e.id !== id) });
  },

  updateSettings(patch: Partial<Settings>) {
    commit({ ...state, settings: { ...state.settings, ...patch } });
  },

  /** Adds clearly flagged sample items, dated relative to today. Only runs on explicit request. */
  loadDemoData() {
    const demo = buildDemoData(todayIn(state.settings.timeZone));
    commit({ ...state, tasks: [...demo.tasks, ...state.tasks], events: [...state.events, ...demo.events] });
  },

  clearDemoData() {
    commit({ ...state, tasks: state.tasks.filter((t) => !t.demo), events: state.events.filter((e) => !e.demo) });
  },

  /** Deletes all tasks and events but keeps settings. */
  deleteAllContent() {
    commit({ ...state, tasks: [], events: [] });
  },
};
