// Points are never stored as an editable balance. The ledger is derived from completion
// records, and every entry has a deterministic id, so nothing can be rewarded twice.
// Cloud Functions run this same code to produce the server's copy.
import { libraryChallenge } from '@/data/challenges';
import { ACHIEVEMENTS } from './achievements';
import { toDateKey } from './dates';
import type { Completion, Level, WeeklyJoin } from './types';
import { completedWeeklyJoins, weekEnd, weeklyById } from './weekly';

export const TIER_POINTS: Record<Level, number> = { quick: 10, standard: 20, stretch: 35 };
export const CUSTOM_POINTS = 10;
/** Daily limits stop points being farmed; completions beyond them still count for streaks. */
export const MAX_REWARDED_PER_DAY = 6;
export const MAX_REWARDED_CUSTOM_PER_DAY = 2;
export const NEW_CATEGORY_POINTS = 15;
export const CIRCLE_BONUS = 5;
export const ACHIEVEMENT_POINTS = { bronze: 20, silver: 35, gold: 60 } as const;

export type RewardKind = 'mission' | 'category' | 'circle' | 'weekly' | 'achievement';

export interface Reward {
  id: string;
  kind: RewardKind;
  label: string;
  points: number;
  dateKey: string;
  at: number;
}

export const challengePoints = (c: { id: string; custom?: boolean; tier: Level }) =>
  c.custom ? CUSTOM_POINTS : TIER_POINTS[c.tier];

export interface LedgerInput {
  completions: Completion[];
  joinedWeekly: WeeklyJoin[];
  unlocked: Record<string, number | undefined>;
}

export const rewardLedger = ({ completions, joinedWeekly, unlocked }: LedgerInput): Reward[] => {
  const ledger: Reward[] = [];
  const perDay = new Map<string, number>();
  const customPerDay = new Map<string, number>();
  const categories = new Set<string>();

  for (const c of [...completions].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))) {
    const library = libraryChallenge(c.challengeId);
    const custom = c.challengeId.startsWith('custom-');
    // Unknown ids earn nothing: the value always comes from our library, not the record.
    if (!library && !custom) continue;
    const rewarded = perDay.get(c.dateKey) ?? 0;
    const customs = customPerDay.get(c.dateKey) ?? 0;
    if (rewarded >= MAX_REWARDED_PER_DAY || (custom && customs >= MAX_REWARDED_CUSTOM_PER_DAY)) continue;
    perDay.set(c.dateKey, rewarded + 1);
    if (custom) customPerDay.set(c.dateKey, customs + 1);
    const base = { dateKey: c.dateKey, at: c.at };
    ledger.push({ ...base, id: `c:${c.id}`, kind: 'mission', label: c.title, points: library ? TIER_POINTS[library.tier] : CUSTOM_POINTS });
    const category = library?.category ?? c.category;
    if (!categories.has(category)) {
      categories.add(category);
      ledger.push({ ...base, id: `new:${category}`, kind: 'category', label: 'First time in a category', points: NEW_CATEGORY_POINTS });
    }
    if (c.circleIds.length) ledger.push({ ...base, id: `g:${c.id}`, kind: 'circle', label: 'Circle mission', points: CIRCLE_BONUS });
  }

  const seen = new Set<string>();
  for (const j of completedWeeklyJoins(joinedWeekly, completions)) {
    const weekly = weeklyById(j.weeklyId)!;
    const id = `w:${j.weeklyId}:${j.weekKey}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const inWeek = completions.filter((c) => c.dateKey >= j.weekKey && c.dateKey <= weekEnd(j.weekKey));
    const at = Math.max(...inWeek.map((c) => c.at));
    ledger.push({ id, kind: 'weekly', label: weekly.title, points: weekly.reward, dateKey: inWeek.find((c) => c.at === at)!.dateKey, at });
  }

  for (const a of ACHIEVEMENTS) {
    const at = unlocked[a.id];
    if (at) ledger.push({ id: `a:${a.id}`, kind: 'achievement', label: a.name, points: ACHIEVEMENT_POINTS[a.metal], dateKey: toDateKey(new Date(at)), at });
  }
  return ledger.sort((a, b) => b.at - a.at);
};

export const totalPoints = (ledger: Reward[]) => ledger.reduce((n, r) => n + r.points, 0);
