import type { DateKey, TimeKey } from '../types';
import { addDays, fromKey, toKey } from './dates';

export interface Suggestion {
  date: DateKey | null;
  time: TimeKey | null;
  /** The text with the date/time words removed. */
  title: string;
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const two = (n: number) => String(n).padStart(2, '0');

/** Picks a date and time out of plain English: "call mum tomorrow at 3pm". Suggestions only. */
export function parseWhen(input: string, now = new Date()): Suggestion {
  let title = input;
  let date: DateKey | null = null;
  let time: TimeKey | null = null;
  const today = toKey(now);
  const take = (re: RegExp) => {
    const m = title.match(re);
    if (m) title = title.replace(m[0], ' ');
    return m;
  };

  const rel = take(/\bin (\d{1,3}) (minute|min|hour|hr|day|week)s?\b/i);
  if (rel) {
    const n = Number(rel[1]);
    const unit = rel[2].toLowerCase();
    if (unit === 'day') date = addDays(today, n);
    else if (unit === 'week') date = addDays(today, 7 * n);
    else {
      const at = new Date(now.getTime() + n * (unit.startsWith('h') ? 3600_000 : 60_000));
      date = toKey(at);
      time = `${two(at.getHours())}:${two(at.getMinutes())}`;
    }
  }
  const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const md = !date ? (take(new RegExp(`\\b(?:on )?${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i')) ?? take(new RegExp(`\\b(?:on )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${MONTH}\\b`, 'i'))) : null;
  if (md) {
    const [name, num] = /^\d/.test(md[1]) ? [md[2], md[1]] : [md[1], md[2]];
    const month = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(name.slice(0, 3).toLowerCase());
    let d = new Date(now.getFullYear(), month, Number(num), 12);
    if (toKey(d) < today) d = new Date(now.getFullYear() + 1, month, Number(num), 12);
    if (d.getMonth() === month) date = toKey(d);
  }
  if (take(/\b(?:at )?noon\b/i)) {
    time = '12:00';
    date ??= today;
  }
  const word = take(/\b(today|tonight|tomorrow|next week)\b/i)?.[1].toLowerCase();
  if (word) {
    date = word === 'tomorrow' ? addDays(today, 1) : word === 'next week' ? addDays(today, 7) : today;
    if (word === 'tonight') time = '20:00';
  }
  if (!date) {
    const day = take(new RegExp(`\\b(?:on |next )?(${DAYS.join('|')})\\b`, 'i'));
    if (day) {
      const ahead = (DAYS.indexOf(day[1].toLowerCase()) - fromKey(today).getDay() + 7) % 7;
      date = addDays(today, ahead || 7);
    }
  }
  const clock = take(/\b(?:at )?(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/i) ?? take(/\bat (\d{1,2}):(\d{2})\b/i);
  if (clock) {
    let h = Number(clock[1]);
    const m = Number(clock[2] ?? 0);
    const half = clock[3]?.toLowerCase();
    if (half) h = (h % 12) + (half === 'pm' ? 12 : 0);
    if (h < 24 && m < 60) {
      time = `${two(h)}:${two(m)}`;
      date ??= time > `${two(now.getHours())}:${two(now.getMinutes())}` ? today : addDays(today, 1);
    }
  }
  return { date, time, title: title.replace(/\s+/g, ' ').trim() || input.trim() };
}
