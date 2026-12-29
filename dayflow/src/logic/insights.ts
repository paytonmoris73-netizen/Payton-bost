import type { CalendarEvent, DateKey, Routine, Task } from '../types';
import { addDays, fromKey, toKey } from './dates';
import { eventsOn } from './recurrence';
import { consistency } from './routines';

const dayOf = (ms: number) => toKey(new Date(ms));

/** Tasks completed per day for the `n` days ending today. */
export function completedByDay(tasks: Task[], today: DateKey, n: number) {
  const days = Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
  const counts = new Map(days.map((d) => [d, 0]));
  for (const t of tasks) {
    if (!t.completedAt) continue;
    const d = dayOf(t.completedAt);
    if (counts.has(d)) counts.set(d, counts.get(d)! + 1);
  }
  return days.map((day) => ({ day, count: counts.get(day)! }));
}

/** Totals for consecutive 7-day blocks, oldest first; the last block ends today. */
export function weeklyTrend(tasks: Task[], today: DateKey, weeks = 6) {
  const days = completedByDay(tasks, today, weeks * 7);
  return Array.from({ length: weeks }, (_, w) => {
    const block = days.slice(w * 7, w * 7 + 7);
    return { day: block[0].day, count: block.reduce((n, d) => n + d.count, 0) };
  });
}

/** Weekday with the most completions ever recorded, or null if there are none. */
export function bestWeekday(tasks: Task[]): { weekday: number; count: number } | null {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const t of tasks) if (t.completedAt) counts[new Date(t.completedAt).getDay()]++;
  const count = Math.max(...counts);
  return count ? { weekday: counts.indexOf(count), count } : null;
}

export function byCategory(tasks: Task[]) {
  const map = new Map<string, { done: number; open: number }>();
  for (const t of tasks) {
    const row = map.get(t.category || 'No category') ?? { done: 0, open: 0 };
    row[t.done ? 'done' : 'open']++;
    map.set(t.category || 'No category', row);
  }
  return [...map].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.done + b.open - (a.done + a.open));
}

/** Event occurrences on the calendar in the last `n` days. DAYFLOW can't know if you attended. */
export function eventsInPast(events: CalendarEvent[], today: DateKey, n = 7) {
  let total = 0;
  for (let i = 0; i < n; i++) total += eventsOn(events, addDays(today, -i)).length;
  return total;
}

export function weekSummary(tasks: Task[], routines: Routine[], events: CalendarEvent[], today: DateKey) {
  const done = completedByDay(tasks, today, 7).reduce((n, d) => n + d.count, 0);
  const active = routines.filter((r) => r.status !== 'archived' && r.status !== 'paused');
  const habit = active.reduce(
    (sum, r) => {
      const c = consistency(r, today, 7, dayOf(r.createdAt));
      return { done: sum.done + c.done, scheduled: sum.scheduled + c.scheduled };
    },
    { done: 0, scheduled: 0 },
  );
  return { done, open: tasks.filter((t) => !t.done).length, events: eventsInPast(events, today), routineDone: habit.done, routineScheduled: habit.scheduled, weekday: fromKey(today).getDay() };
}
