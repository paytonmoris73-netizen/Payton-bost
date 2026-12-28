import type { CalendarEvent, DateString } from "../data/types";

const pad = (n: number) => String(n).padStart(2, "0");

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function browserTimeZone(): string {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return tz && isValidTimeZone(tz) ? tz : "UTC";
}

export function isDateString(v: unknown): v is DateString {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function parts(date: DateString) {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d };
}

function toUTC(date: DateString): Date {
  const { y, m, d } = parts(date);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUTC(dt: Date): DateString {
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function addDays(date: DateString, n: number): DateString {
  const dt = toUTC(date);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromUTC(dt);
}

export function addMonths(date: DateString, n: number): DateString {
  const { y, m, d } = parts(date);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, lastDay));
  return fromUTC(first);
}

/** 0 = Sunday. */
export function weekday(date: DateString): number {
  return toUTC(date).getUTCDay();
}

export function diffDays(a: DateString, b: DateString): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

export function startOfWeek(date: DateString, weekStartsOn: 0 | 1): DateString {
  const delta = (weekday(date) - weekStartsOn + 7) % 7;
  return addDays(date, -delta);
}

export function todayIn(timeZone: string, now: Date = new Date()): DateString {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export function minutesNowIn(timeZone: string, now: Date = new Date()): number {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return Number(p.hour) * 60 + Number(p.minute);
}

export function formatDate(date: DateString, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(undefined, { ...opts, timeZone: "UTC" }).format(toUTC(date));
}

export function formatMinutes(min: number, hour12: boolean): string {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  if (!hour12) return `${pad(h)}:${pad(m)}`;
  const suffix = h < 12 ? "AM" : "PM";
  return `${h % 12 || 12}:${pad(m)} ${suffix}`;
}

export function minutesToInput(min: number): string {
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

export function inputToMinutes(v: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  return h < 24 && mi < 60 ? h * 60 + mi : null;
}

export function greetingFor(minutes: number): string {
  if (minutes < 5 * 60) return "Still up?";
  if (minutes < 12 * 60) return "Good morning.";
  if (minutes < 17 * 60) return "Good afternoon.";
  if (minutes < 22 * 60) return "Good evening.";
  return "Winding down?";
}

/** Month grid: array of weeks, each an array of 7 dates, covering the month of `anchor`. */
export function monthGrid(anchor: DateString, weekStartsOn: 0 | 1): DateString[][] {
  const { y, m } = parts(anchor);
  const first = fromUTC(new Date(Date.UTC(y, m - 1, 1)));
  const last = fromUTC(new Date(Date.UTC(y, m, 0)));
  let cursor = startOfWeek(first, weekStartsOn);
  const weeks: DateString[][] = [];
  while (cursor <= last) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

export interface Occurrence {
  event: CalendarEvent;
  date: DateString;
  key: string;
}

/** Whether `event` happens on `date` (handles recurrence). */
export function occursOn(event: CalendarEvent, date: DateString): boolean {
  if (date < event.date) return false;
  if (event.repeatUntil && date > event.repeatUntil) return false;
  switch (event.repeat) {
    case "none":
      return date === event.date;
    case "daily":
      return true;
    case "weekly":
      return diffDays(event.date, date) % 7 === 0;
    case "monthly": {
      const a = parts(event.date);
      const b = parts(date);
      const lastDay = new Date(Date.UTC(b.y, b.m, 0)).getUTCDate();
      return b.d === Math.min(a.d, lastDay);
    }
  }
}

export function occurrencesBetween(events: CalendarEvent[], from: DateString, to: DateString): Occurrence[] {
  const out: Occurrence[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const event of events) {
      if (occursOn(event, d)) out.push({ event, date: d, key: `${event.id}@${d}` });
    }
  }
  return out.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      Number(b.event.allDay) - Number(a.event.allDay) ||
      a.event.start - b.event.start,
  );
}
