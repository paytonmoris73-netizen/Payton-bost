/**
 * The data a native home-screen widget would show. Not used by any widget yet
 * (see docs/WIDGETS.md); it keeps widget content defined and tested in one place.
 */
import type { CalendarEvent, DateKey, Task } from '../types';
import type { Due } from './reminders';
import { nextEvent } from './recurrence';
import { compareTasks, dayProgress } from './tasks';
import { toKey } from './dates';

export function widgetSnapshot(tasks: Task[], events: CalendarEvent[], upcoming: Due[], today: DateKey, time: string) {
  const next = nextEvent(events, today, time);
  return {
    version: 1,
    day: today,
    tasks: tasks.filter((t) => !t.done && t.due !== null && t.due <= today).sort((a, b) => compareTasks(a, b)).slice(0, 4).map((t) => ({ id: t.id, title: t.title, link: `dayflow://task?id=${t.id}` })),
    nextEvent: next ? { title: next.event.title, date: next.date, start: next.event.start } : null,
    progress: dayProgress(tasks, today, (t) => !!t.completedAt && toKey(new Date(t.completedAt)) === today),
    reminders: upcoming.slice(0, 3).map((r) => ({ title: r.title, at: r.at })),
    captureLink: 'dayflow://capture',
  };
}
