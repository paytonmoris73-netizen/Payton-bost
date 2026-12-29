import type { DateKey, Routine, Step } from '../types';
import { addDays, fromKey } from './dates';

/** Older habits have no steps; treat them as one step named after the routine. */
export const stepsOf = (r: Routine): Step[] => (r.steps?.length ? r.steps : [{ id: 'all', title: r.title }]);

export const scheduledOn = (r: Routine, day: DateKey) => !r.days?.length || r.days.includes(fromKey(day).getDay());

export const isActive = (r: Routine) => (r.status ?? 'active') === 'active';

export function doneSteps(r: Routine, day: DateKey): string[] {
  const ids = new Set(stepsOf(r).map((s) => s.id));
  const logged = (r.log?.[day] ?? []).filter((id) => ids.has(id));
  return logged.length || !r.doneOn.includes(day) ? logged : [...ids];
}

const HISTORY_DAYS = 120;

export function toggleStep(r: Routine, day: DateKey, stepId: string): Routine {
  const before = doneSteps(r, day);
  const after = before.includes(stepId) ? before.filter((x) => x !== stepId) : [...before, stepId];
  const log = { ...r.log, [day]: after };
  if (!after.length) delete log[day];
  const keep = addDays(day, -HISTORY_DAYS);
  for (const key of Object.keys(log)) if (key < keep) delete log[key];
  const complete = after.length === stepsOf(r).length;
  const doneOn = r.doneOn.filter((d) => d !== day);
  return { ...r, log, doneOn: (complete ? [...doneOn, day].sort() : doneOn).slice(-366) };
}

/** Completed out of scheduled days over the last `n` days (not counting days before it existed). */
export function consistency(r: Routine, today: DateKey, n = 7, createdDay: DateKey = '0000') {
  let scheduled = 0, done = 0;
  for (let i = 0; i < n; i++) {
    const day = addDays(today, -i);
    const finished = r.doneOn.includes(day);
    if (finished || (day >= createdDay && scheduledOn(r, day))) scheduled++;
    if (finished) done++;
  }
  return { done, scheduled };
}
