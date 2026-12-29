import { addDays, dayOfWeek, weekDays } from './dates';
import type { Completion, RestSchedule } from './types';

export const MAX_REST_WEEKDAYS = 3;
export const MAX_REST_DATES_PER_WEEK = 2;
export const MAX_BREAK_DAYS = 14;

export const emptyRest = (): RestSchedule => ({ history: [], dates: [] });

export const restWeekdaysOn = (rest: RestSchedule, key: string): number[] => {
  let current: number[] = [];
  for (const entry of [...rest.history].sort((a, b) => a.from.localeCompare(b.from))) {
    if (entry.from <= key) current = entry.weekdays;
  }
  return current;
};

export const isRestDay = (rest: RestSchedule, key: string): boolean =>
  rest.dates.includes(key) ||
  restWeekdaysOn(rest, key).includes(dayOfWeek(key)) ||
  (rest.breaks ?? []).some((b) => key >= b.from && key <= b.to);

/** The break that is running today or still to come. */
export const upcomingBreak = (rest: RestSchedule, today: string) => (rest.breaks ?? []).find((b) => b.to >= today);

/** Plan a break from today or later. One at a time, never backdated, at most two weeks. */
export const planBreak = (rest: RestSchedule, from: string, days: number, today: string): RestSchedule => {
  if (from < today || days < 1 || upcomingBreak(rest, today)) return rest;
  const to = addDays(from, Math.min(days, MAX_BREAK_DAYS) - 1);
  return { ...rest, breaks: [...(rest.breaks ?? []), { from, to }] };
};

/** End a break early. Days already rested stay rested. */
export const endBreak = (rest: RestSchedule, today: string): RestSchedule => ({
  ...rest,
  breaks: (rest.breaks ?? []).flatMap((b) => {
    if (b.to < today) return [b];
    return b.from >= today ? [] : [{ from: b.from, to: addDays(today, -1) }];
  }),
});

/** Change the weekly rest schedule from today on. Past days keep the schedule they had. */
export const setRestWeekdays = (rest: RestSchedule, weekdays: number[], today: string): RestSchedule => ({
  ...rest,
  history: [
    ...rest.history.filter((h) => h.from < today),
    { from: today, weekdays: [...new Set(weekdays)].slice(0, MAX_REST_WEEKDAYS).sort() },
  ],
});

/** One-off rest days can't be added in the past, so they can't be used to repair a streak. */
export const toggleRestDate = (rest: RestSchedule, key: string, today: string): RestSchedule => {
  if (key < today) return rest;
  if (rest.dates.includes(key)) return { ...rest, dates: rest.dates.filter((d) => d !== key) };
  const week = weekDays(key);
  if (rest.dates.filter((d) => week.includes(d)).length >= MAX_REST_DATES_PER_WEEK) return rest;
  return { ...rest, dates: [...rest.dates, key] };
};

export interface StreakStats {
  current: number;
  best: number;
  total: number;
  activeDays: number;
  doneToday: boolean;
  restToday: boolean;
}

export const activeDaySet = (completions: Pick<Completion, 'dateKey'>[]) =>
  new Set(completions.map((c) => c.dateKey));

/**
 * Each completion keeps the calendar day it was made on, so changing time zone never
 * rewrites history. After flying west the latest day can be "tomorrow"; count it.
 */
export const effectiveToday = (completions: Pick<Completion, 'dateKey'>[], today: string) => {
  const next = addDays(today, 1);
  return completions.some((c) => c.dateKey === next) ? next : today;
};

/**
 * A streak counts active days. Rest days neither add to it nor break it, and today
 * never breaks it while it is still in progress.
 */
export const streakStats = (
  completions: Pick<Completion, 'dateKey'>[],
  rest: RestSchedule,
  localToday: string,
): StreakStats => {
  const today = effectiveToday(completions, localToday);
  const days = activeDaySet(completions.filter((c) => c.dateKey <= today));
  const first = [...days].sort()[0];
  let current = 0;
  let best = 0;
  if (first) {
    let run = 0;
    for (let key = first; key <= today; key = addDays(key, 1)) {
      if (days.has(key)) best = Math.max(best, ++run);
      else if (!isRestDay(rest, key) && key !== today) run = 0;
    }
    current = run;
  }
  return {
    current,
    best,
    total: completions.length,
    activeDays: days.size,
    doneToday: days.has(localToday),
    restToday: isRestDay(rest, localToday),
  };
};

/** Active days against planned (non-rest) days so far this month. */
export const monthParticipation = (completions: Pick<Completion, 'dateKey'>[], rest: RestSchedule, today: string) => {
  const days = activeDaySet(completions);
  let active = 0;
  let planned = 0;
  for (let key = `${today.slice(0, 7)}-01`; key <= today; key = addDays(key, 1)) {
    if (days.has(key)) active += 1;
    if (days.has(key) || !isRestDay(rest, key)) planned += 1;
  }
  return { active, planned, rate: planned ? active / planned : 0 };
};

/** Days since the last completion, ignoring rest days; null with no history. */
export const daysAway = (completions: Pick<Completion, 'dateKey'>[], rest: RestSchedule, today: string) => {
  const last = [...activeDaySet(completions)].sort().pop();
  if (!last) return null;
  let missed = 0;
  for (let key = addDays(last, 1); key < today; key = addDays(key, 1)) if (!isRestDay(rest, key)) missed += 1;
  return missed;
};

export interface WeekMomentum {
  days: { key: string; active: boolean; rest: boolean; future: boolean; today: boolean; count: number }[];
  activeDays: number;
  plannedDays: number;
  completions: number;
  /** activeDays / plannedDays, 0..1 */
  rate: number;
}

export const weekMomentum = (
  completions: Pick<Completion, 'dateKey'>[],
  rest: RestSchedule,
  today: string,
): WeekMomentum => {
  const days = weekDays(today).map((key) => {
    const count = completions.filter((c) => c.dateKey === key).length;
    return { key, count, active: count > 0, rest: isRestDay(rest, key), future: key > today, today: key === today };
  });
  const activeDays = days.filter((d) => d.active).length;
  // A rest day that was used anyway still counts as planned, so the rate never exceeds 100%.
  const plannedDays = days.filter((d) => !d.rest || d.active).length;
  return {
    days,
    activeDays,
    plannedDays,
    completions: days.reduce((n, d) => n + d.count, 0),
    rate: plannedDays ? activeDays / plannedDays : 0,
  };
};
