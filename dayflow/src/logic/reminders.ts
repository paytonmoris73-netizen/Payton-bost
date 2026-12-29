import type { CalendarEvent, DateKey, Notice, Prefs, Reminder, Routine, Task, TimeKey } from '../types';
import { addDays, formatTime, fromKey, toKey } from './dates';
import { occursOn } from './recurrence';
import { isActive, scheduledOn } from './routines';

export interface Due {
  /** Stable for one occurrence, so it can't be delivered or scheduled twice. */
  id: string;
  kind: Notice['kind'];
  sourceId: string;
  title: string;
  body: string;
  at: number;
}

export interface Sources {
  tasks: Task[];
  events: CalendarEvent[];
  routines: Routine[];
  reminders: Reminder[];
  briefings?: Prefs['assistant']['notify'];
}

/** Local wall-clock time on this device. */
export function atLocal(date: DateKey, time: TimeKey): number {
  const d = fromKey(date);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

const stamp = (date: DateKey, time: TimeKey) => `${date}-${time.replace(':', '')}`;

/** Every reminder that should fire between two instants, soonest first. */
export function planReminders(src: Sources, notify: Prefs['notify'], from: number, to: number): Due[] {
  const out: Due[] = [];
  const days: DateKey[] = [];
  // One extra day either side: an event reminder can be up to a day before its event.
  for (let d = addDays(toKey(new Date(from)), -1); d <= addDays(toKey(new Date(to)), 1); d = addDays(d, 1)) days.push(d);
  const add = (due: Due) => due.at >= from && due.at <= to && out.push(due);

  if (notify.tasks) {
    for (const t of src.tasks) {
      if (t.done || !t.due || !t.remindAt) continue;
      add({ id: `task-${t.id}-${stamp(t.due, t.remindAt)}`, kind: 'task', sourceId: t.id, title: t.title, body: `Task due ${formatTime(t.remindAt)}`, at: atLocal(t.due, t.remindAt) });
    }
  }
  if (notify.events) {
    for (const e of src.events) {
      if (e.reminder == null) continue;
      for (const day of days) {
        if (!occursOn(e, day)) continue;
        add({ id: `event-${e.id}-${stamp(day, e.start)}`, kind: 'event', sourceId: e.id, title: e.title, body: `Starts at ${formatTime(e.start)}`, at: atLocal(day, e.start) - e.reminder * 60_000 });
      }
    }
  }
  if (notify.routines) {
    for (const r of src.routines) {
      if (!r.remind || !r.time || !isActive(r)) continue;
      for (const day of days) {
        if (!scheduledOn(r, day) || r.doneOn.includes(day)) continue;
        add({ id: `routine-${r.id}-${stamp(day, r.time)}`, kind: 'routine', sourceId: r.id, title: r.title, body: 'Ready when you are', at: atLocal(day, r.time) });
      }
    }
  }
  if (notify.reminders) {
    for (const r of src.reminders) {
      if (r.done) continue;
      const rule = { date: r.date, repeat: r.repeat, until: null, skipped: [] } as unknown as CalendarEvent;
      for (const day of days) {
        if (!occursOn(rule, day)) continue;
        add({ id: `reminder-${r.id}-${stamp(day, r.time)}`, kind: 'reminder', sourceId: r.id, title: r.title, body: `Reminder for ${formatTime(r.time)}`, at: atLocal(day, r.time) });
      }
    }
  }
  for (const [kind, set] of Object.entries(src.briefings ?? {})) {
    if (!set.on) continue;
    for (const day of days) {
      if (kind === 'weekly' && fromKey(day).getDay() !== 0) continue;
      // The text stays generic: it's written ahead of time and can show on a lock screen.
      const name = kind === 'morning' ? 'morning briefing' : kind === 'evening' ? 'evening recap' : 'weekly overview';
      add({ id: `briefing-${kind}-${stamp(day, set.time)}`, kind: 'briefing', sourceId: kind, title: `Your ${name}`, body: 'Open DAYFLOW to see it', at: atLocal(day, set.time) });
    }
  }
  return out.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
}

/** iOS keeps at most 64 pending notifications per app. */
export const MAX_SCHEDULED = 60;

/** What to cancel and add so the device matches the plan, without duplicates. */
export function diffSchedule(scheduled: string[], plan: Due[]) {
  const want = plan.slice(0, MAX_SCHEDULED);
  const key = (d: Due) => `df:${d.id}@${d.at}`;
  const wanted = new Set(want.map(key));
  const have = new Set(scheduled);
  return {
    cancel: scheduled.filter((id) => id.startsWith('df:') && !wanted.has(id)),
    add: want.filter((d) => !have.has(key(d))).map((d) => ({ identifier: key(d), due: d })),
  };
}
