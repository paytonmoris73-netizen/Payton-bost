/** Proposes a day. It only reads existing commitments; nothing here changes them. */
import { addDays } from '../logic/dates';
import { eventsOn } from '../logic/recurrence';
import { isActive, scheduledOn } from '../logic/routines';
import { compareTasks, rankOf } from '../logic/tasks';
import type { DateKey, Task, TimeKey } from '../types';
import type { Context, Slot } from './types';

export const toMinutes = (t: TimeKey) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const toTime = (m: number): TimeKey => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const BREAK = 10;
const MAX_SLOTS = 6;

/** A rough guess the user can change: by subtasks, otherwise by wording. */
export function estimate(task: Task): number {
  const steps = task.subtasks?.filter((s) => !s.done).length ?? 0;
  if (steps) return Math.min(120, steps * 20);
  if (/\b(study|essay|project|report|homework|revis)/i.test(task.title)) return 60;
  if (/\b(call|email|pay|text|send|book)\b/i.test(task.title)) return 15;
  return 30;
}

export interface Block { id: string; title: string; kind: 'event' | 'routine'; start: TimeKey; end: TimeKey }

export function commitments(c: Context, day: DateKey): Block[] {
  const events: Block[] = eventsOn(c.events, day).map((e) => ({ id: e.id, title: e.title, kind: 'event', start: e.start, end: e.end }));
  const routines: Block[] = c.routines
    .filter((r) => isActive(r) && r.time && scheduledOn(r, day))
    .map((r) => ({ id: r.id, title: r.title, kind: 'routine', start: r.time!, end: toTime(Math.min(1439, toMinutes(r.time!) + (r.duration || 20))) }));
  return [...events, ...routines].sort((a, b) => a.start.localeCompare(b.start));
}

const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) => a.start < b.end && b.start < a.end;

/** Human-readable clashes among commitments and suggestions. */
export function conflicts(slots: Slot[], fixed: Block[]): string[] {
  const out: string[] = [];
  const all = [...fixed, ...slots];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) if (overlaps(all[i], all[j])) out.push(`“${all[i].title}” overlaps “${all[j].title}”`);
  }
  return out;
}

export function freeGaps(fixed: { start: TimeKey; end: TimeKey }[], from: number, to: number): [number, number][] {
  let at = from;
  const gaps: [number, number][] = [];
  for (const b of [...fixed].sort((x, y) => x.start.localeCompare(y.start))) {
    const start = toMinutes(b.start);
    if (start > at) gaps.push([at, Math.min(start, to)]);
    at = Math.max(at, toMinutes(b.end));
  }
  if (to > at) gaps.push([at, to]);
  return gaps.filter(([a, b]) => b - a >= 15);
}

export interface PlanOptions {
  from?: TimeKey;
  to?: TimeKey;
  /** Changes the ordering, for "Regenerate". */
  variant?: number;
  /** A block the user asked to make room for. */
  focus?: string | null;
  exclude?: Set<string>;
}

export function planDay(c: Context, date: DateKey, o: PlanOptions = {}) {
  let from = toMinutes(o.from ?? c.settings.dayStart);
  const to = toMinutes(o.to ?? c.settings.dayEnd);
  if (date === c.today) from = Math.max(from, Math.ceil(toMinutes(c.time) / 15) * 15);
  const variant = (o.variant ?? 0) % 3;
  // A task already on that day's calendar isn't suggested twice.
  const booked = new Set(eventsOn(c.events, date).map((e) => e.title.toLowerCase()));
  const open = c.tasks
    .filter((t) => !t.done && !booked.has(t.title.toLowerCase()) && !o.exclude?.has(t.id) && (t.due === null || t.due <= addDays(date, 3) || rankOf(t.priority, c.priorities) === 0))
    .sort((a, b) => compareTasks(a, b, variant === 1 ? 'priority' : 'smart', c.priorities));
  if (variant === 2) open.sort((a, b) => estimate(a) - estimate(b));
  const queue: { title: string; minutes: number; taskId: string | null }[] = open.map((t) => ({ title: t.title, minutes: estimate(t), taskId: t.id }));
  if (o.focus) queue.unshift({ title: o.focus, minutes: 60, taskId: null });

  const gaps = freeGaps(commitments(c, date), from, to);
  const slots: Slot[] = [];
  const left: typeof queue = [];
  for (const item of queue) {
    const gap = slots.length < MAX_SLOTS ? gaps.find(([a, b]) => b - a >= item.minutes) : undefined;
    if (!gap) {
      left.push(item);
      continue;
    }
    slots.push({ id: `${date}-${item.taskId ?? 'focus'}`, title: item.title, date, start: toTime(gap[0]), end: toTime(gap[0] + item.minutes), taskId: item.taskId });
    gap[0] += item.minutes + BREAK;
  }
  slots.sort((a, b) => a.start.localeCompare(b.start));
  return { slots, skipped: left.map((l) => l.title).slice(0, 20), from: toTime(Math.min(from, 1439)), to: toTime(to) };
}
