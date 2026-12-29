import { dayNumber } from './dates';
import type { CategoryId, Challenge, TimePref } from './types';

const LIMIT: Record<TimePref, number> = { few: 6, ten: 12, twenty: 25, flexible: Infinity };

export const matchesPrefs = (c: Challenge, interests: CategoryId[], time: TimePref) =>
  (interests.length === 0 || interests.includes(c.category)) && c.minutes <= LIMIT[time];

/** Deterministic daily pick that rotates through matching challenges. */
export const dailyDrop = (
  library: Challenge[],
  dateKey: string,
  interests: CategoryId[],
  time: TimePref,
): Challenge => {
  let pool = library.filter((c) => matchesPrefs(c, interests, time));
  if (pool.length < 3) pool = library.filter((c) => interests.length === 0 || interests.includes(c.category));
  // A stride coprime with most pool sizes mixes categories between consecutive days.
  const stride = [7, 11, 13].find((s) => pool.length % s !== 0) ?? 1;
  return pool[(dayNumber(dateKey) * stride) % pool.length];
};

/** Ranks by chosen interests and time, then favours things not tried yet. */
export const recommended = (
  library: Challenge[],
  interests: CategoryId[],
  time: TimePref,
  doneIds: Set<string>,
  count = 6,
) => {
  const score = (c: Challenge) =>
    (interests.includes(c.category) ? 4 : 0) + (c.minutes <= LIMIT[time] ? 2 : 0) + (doneIds.has(c.id) ? 0 : 1);
  return [...library].sort((a, b) => score(b) - score(a)).slice(0, count);
};
