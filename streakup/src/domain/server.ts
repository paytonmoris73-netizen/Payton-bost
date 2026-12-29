// What Cloud Functions publish as the authoritative record. Pure, so it can be tested.
import { levelFor } from './levels';
import { rewardLedger, totalPoints, type LedgerInput } from './rewards';
import { addDays } from './dates';
import { emptyRest, MAX_BREAK_DAYS, MAX_REST_DATES_PER_WEEK, MAX_REST_WEEKDAYS, streakStats } from './streaks';
import { weekKey } from './dates';
import type { RestSchedule } from './types';

/** How late a planned rest day may reach the server (offline use, time zones). */
export const REST_GRACE_DAYS = 2;

/**
 * Fold the rest days a device reports into the ones already on record. Anything already
 * recorded stays; nothing new may be dated further back than the grace period, so a
 * streak can't be repaired after the fact.
 */
export const acceptRest = (recorded: RestSchedule | null, incoming: RestSchedule | null | undefined, today: string): RestSchedule => {
  const base = recorded ?? emptyRest();
  if (!incoming) return base;
  const oldest = addDays(today, -REST_GRACE_DAYS);

  const dates = base.dates.filter((d) => d < oldest || incoming.dates.includes(d));
  for (const d of [...incoming.dates].sort()) {
    if (d < oldest || dates.includes(d)) continue;
    if (dates.filter((x) => weekKey(x) === weekKey(d)).length < MAX_REST_DATES_PER_WEEK) dates.push(d);
  }

  const history = base.history.filter((h) => h.from < oldest);
  for (const h of [...incoming.history, ...base.history]) {
    if (h.from >= oldest && !history.some((x) => x.from === h.from))
      history.push({ from: h.from, weekdays: h.weekdays.slice(0, MAX_REST_WEEKDAYS) });
  }

  // Breaks may be shortened or cancelled, but the past part stays.
  const breaks = (base.breaks ?? []).flatMap((b) => {
    if (b.to < oldest) return [b];
    const now = (incoming.breaks ?? []).find((x) => x.from === b.from);
    if (now) return [{ from: b.from, to: now.to < b.to ? now.to : b.to }];
    return b.from < oldest ? [{ from: b.from, to: addDays(oldest, -1) }] : [];
  });
  for (const b of incoming.breaks ?? []) {
    const overlaps = breaks.some((x) => b.from <= x.to && b.to >= x.from);
    if (b.from >= oldest && b.to >= b.from && !overlaps)
      breaks.push({ from: b.from, to: b.to < addDays(b.from, MAX_BREAK_DAYS) ? b.to : addDays(b.from, MAX_BREAK_DAYS - 1) });
  }
  return { history: history.sort((a, b) => a.from.localeCompare(b.from)), dates, breaks };
};

export const serverRecord = (input: LedgerInput & { rest: RestSchedule; today: string }) => {
  const ledger = rewardLedger(input);
  const points = totalPoints(ledger);
  const { current, best, total, activeDays } = streakStats(input.completions, input.rest, input.today);
  return { ledger, stats: { points, level: levelFor(points).current.level, current, best, total, activeDays } };
};
