// Rules for starting and completing challenges, choosing the Daily Drop and recommending.
import { addDays, dayNumber, weekKey } from './dates';
import type { CategoryId, Challenge, Completion, DailyDrop, Level, TimePref } from './types';

export type Availability = { ok: true } | { ok: false; reason: string };

/** Whether a challenge can be completed (again) today. */
export const availability = (challenge: Challenge, completions: Completion[], today: string): Availability => {
  if (challenge.archived) return { ok: false, reason: 'This challenge is archived.' };
  const mine = completions.filter((c) => c.challengeId === challenge.id);
  if (mine.some((c) => c.dateKey === today)) return { ok: false, reason: 'Completed today' };
  if (challenge.frequency === 'once' && mine.length) return { ok: false, reason: 'Completed' };
  if (challenge.frequency === 'weekly' && mine.some((c) => weekKey(c.dateKey) === weekKey(today)))
    return { ok: false, reason: 'Completed this week' };
  if (challenge.frequency === 'weekdays' && [0, 6].includes(new Date(`${today}T12:00:00Z`).getUTCDay()))
    return { ok: false, reason: 'Back on Monday' };
  return { ok: true };
};

export interface Taste {
  interests: CategoryId[];
  timePref: TimePref;
  completions: Completion[];
  /** 1 = more like this, -1 = less. */
  feedback: Record<string, 1 | -1>;
  dismissed: string[];
  today: string;
}

const TIME_LIMIT: Record<TimePref, number> = { few: 6, ten: 12, twenty: 25, flexible: Infinity };

// Stable pseudo-random tiebreak, so picks change daily without reshuffling within a day.
const noise = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
};

export const scorer = (library: Challenge[], taste: Taste) => {
  const byId = new Map(library.map((c) => [c.id, c]));
  const favour = new Map<CategoryId, number>();
  const bump = (category: CategoryId, amount: number) => favour.set(category, (favour.get(category) ?? 0) + amount);
  taste.completions.forEach((c) => bump(c.category, 1 / Math.max(1, taste.completions.length)));
  Object.entries(taste.feedback).forEach(([id, vote]) => {
    const challenge = byId.get(id);
    if (challenge) bump(challenge.category, vote * 0.25);
  });
  const lastDone = new Map<string, string>();
  taste.completions.forEach((c) => {
    if (c.dateKey > (lastDone.get(c.challengeId) ?? '')) lastDone.set(c.challengeId, c.dateKey);
  });

  return (c: Challenge) => {
    const last = lastDone.get(c.id);
    const age = last ? dayNumber(taste.today) - dayNumber(last) : Infinity;
    return (
      (taste.interests.includes(c.category) ? 3 : 0) +
      (favour.get(c.category) ?? 0) * 2 +
      (c.minutes <= TIME_LIMIT[taste.timePref] ? 1.5 : 0) +
      (taste.feedback[c.id] ?? 0) * 2 -
      (age < 7 ? 6 : age < 30 ? 2 : 0) +
      noise(`${taste.today}:${c.id}`) * 2.5
    );
  };
};

export const recommend = (library: Challenge[], taste: Taste, count = 6): Challenge[] => {
  const score = scorer(library, taste);
  const hidden = new Set(taste.dismissed);
  const ranked = library.filter((c) => !hidden.has(c.id)).map((c) => ({ c, s: score(c) })).sort((a, b) => b.s - a.s);
  // Keep the list varied: at most two from one category.
  const used = new Map<string, number>();
  const out: Challenge[] = [];
  for (const { c } of ranked) {
    if ((used.get(c.category) ?? 0) >= 2) continue;
    used.set(c.category, (used.get(c.category) ?? 0) + 1);
    out.push(c);
    if (out.length === count) break;
  }
  return out;
};

export const DROP_MEMORY_DAYS = 14;
const TIERS: Level[] = ['quick', 'standard', 'stretch'];

/**
 * One challenge per tier, preferring different categories, and nothing offered or
 * completed in the last two weeks. Call once a day and keep the result.
 */
export const buildDrop = (library: Challenge[], taste: Taste, history: DailyDrop[]): DailyDrop => {
  const since = addDays(taste.today, -DROP_MEMORY_DAYS);
  const recent = new Set([
    ...history.filter((d) => d.dateKey >= since && d.dateKey !== taste.today).flatMap((d) => Object.values(d.ids)),
    ...taste.completions.filter((c) => c.dateKey >= since).map((c) => c.challengeId),
    ...taste.dismissed,
  ]);
  const score = scorer(library, taste);
  const taken = new Set<CategoryId>();
  const ids = {} as Record<Level, string>;
  for (const tier of TIERS) {
    const tierAll = library.filter((c) => c.tier === tier);
    const fresh = tierAll.filter((c) => !recent.has(c.id));
    const pool = fresh.length ? fresh : tierAll;
    const varied = pool.filter((c) => !taken.has(c.category));
    const pick = (varied.length ? varied : pool).reduce((best, c) => (score(c) > score(best) ? c : best));
    taken.add(pick.category);
    ids[tier] = pick.id;
  }
  return { dateKey: taste.today, ids, selectedId: null };
};
