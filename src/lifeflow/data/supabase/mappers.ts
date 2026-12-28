import type { CalendarEvent, Settings, Task } from "../types";

/** Row shapes as stored in Postgres (snake_case). Kept next to the mappers so a schema change touches one place. */
export interface TaskRow {
  id: string; title: string; description: string; category: Task["category"]; priority: Task["priority"];
  due_date: string | null; done: boolean; completed_at: string | null; repeat: Task["repeat"];
  spawned_next_id: string | null; demo: boolean; created_at: string;
}
export interface EventRow {
  id: string; title: string; description: string; location: string; event_date: string; all_day: boolean;
  start_minute: number; end_minute: number; category: CalendarEvent["category"]; repeat: CalendarEvent["repeat"];
  repeat_until: string | null; demo: boolean;
}
export interface ProfileRow {
  display_name: string; theme: Settings["theme"]; time_zone: string; week_starts_on: 0 | 1; hour12: boolean; sidebar_collapsed: boolean;
}

export const taskFromRow = (r: TaskRow): Task => ({
  id: r.id, title: r.title, description: r.description, category: r.category, priority: r.priority,
  dueDate: r.due_date, done: r.done, completedAt: r.completed_at, repeat: r.repeat,
  createdAt: r.created_at, spawnedNextId: r.spawned_next_id ?? undefined, demo: r.demo || undefined,
});
export const taskToRow = (t: Task) => ({
  id: t.id, title: t.title, description: t.description, category: t.category, priority: t.priority,
  due_date: t.dueDate, done: t.done, completed_at: t.completedAt, repeat: t.repeat,
  spawned_next_id: t.spawnedNextId ?? null, demo: t.demo ?? false, created_at: t.createdAt,
});

export const eventFromRow = (r: EventRow): CalendarEvent => ({
  id: r.id, title: r.title, description: r.description, location: r.location, date: r.event_date,
  allDay: r.all_day, start: r.start_minute, end: r.end_minute, category: r.category, repeat: r.repeat,
  repeatUntil: r.repeat_until, demo: r.demo || undefined,
});
export const eventToRow = (e: CalendarEvent) => ({
  id: e.id, title: e.title, description: e.description, location: e.location, event_date: e.date,
  all_day: e.allDay, start_minute: e.start, end_minute: e.end, category: e.category, repeat: e.repeat,
  repeat_until: e.repeatUntil, demo: e.demo ?? false,
});

export const settingsFromRow = (r: ProfileRow): Settings => ({
  name: r.display_name, theme: r.theme, timeZone: r.time_zone, weekStartsOn: r.week_starts_on,
  hour12: r.hour12, sidebarCollapsed: r.sidebar_collapsed,
});
export const settingsToRow = (s: Settings) => ({
  display_name: s.name, theme: s.theme, time_zone: s.timeZone, week_starts_on: s.weekStartsOn,
  hour12: s.hour12, sidebar_collapsed: s.sidebarCollapsed,
});
