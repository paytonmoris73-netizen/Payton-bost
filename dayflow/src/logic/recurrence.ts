import type { CalendarEvent, DateKey } from '../types';
import { addDays, fromKey } from './dates';

/** Does this event (or one of its repeats) fall on `date`? Monthly/yearly repeats skip months lacking that day. */
export function occursOn(event: CalendarEvent, date: DateKey): boolean {
  if (date < event.date || event.skipped.includes(date)) return false;
  if (event.repeat === 'none') return date === event.date;
  if (event.until && date > event.until) return false;
  switch (event.repeat) {
    case 'daily':
      return true;
    case 'weekly':
      return fromKey(date).getDay() === fromKey(event.date).getDay();
    case 'monthly':
      return date.slice(8) === event.date.slice(8);
    case 'yearly':
      return date.slice(5) === event.date.slice(5);
  }
}

export const eventsOn = (events: CalendarEvent[], date: DateKey) =>
  events.filter((e) => occursOn(e, date)).sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));

/** The next event still ahead (or in progress), looking up to `horizon` days out. */
export function nextEvent(events: CalendarEvent[], today: DateKey, time: string, horizon = 60) {
  for (let i = 0; i <= horizon; i++) {
    const date = addDays(today, i);
    const found = eventsOn(events, date).find((e) => i > 0 || e.end >= time);
    if (found) return { event: found, date };
  }
  return null;
}
