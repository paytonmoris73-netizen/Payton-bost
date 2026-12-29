import { addDays, dayOfWeek, weekDays } from './dates';
import type { Completion, RestSchedule } from './types';

export const MAX_REST_WEEKDAYS = 3;
export const MAX_REST_DATES_PER_WEEK = 2;

export const emptyRest = (): RestSchedule => ({ history: [], dates: [] });

export const restWeekdaysOn = (rest: RestSchedule, key: string): number[] => {
  let current: number[] = [];
  for (const entry of [...rest.history].sort((a, b) => a.from.localeCompare(b.from))) {
    if (entry.from <= key) current = entry.weekdays;
  }
  return current;
};

export const isRestDay = (rest: RestSchedule, key: string): boolean =>
  rest.dates.includes(key) || restWeekdaysOn(rest, key).includes(dayOfWeek(key));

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
 * A streak counts active days. Rest days neither add to it nor break it, and today
 * never breaks it while it is still in progress.
 */
export const streakStats = (
  completions: Pick<Completion, 'dateKey'>[],
  rest: RestSchedule,
  today: string,
): StreakStats => {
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
    doneToday: days.has(today),
    restToday: isRestDay(rest, today),
  };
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
