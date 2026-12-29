import { addDays, weekKey } from './dates';
import type { Completion, WeeklyChallenge, WeeklyJoin } from './types';

export const WEEKLY: WeeklyChallenge[] = [
  { id: 'w-five', title: 'Show Up Five', description: 'Complete any five missions this week.', target: 5, metric: 'completions', reward: 50 },
  { id: 'w-learn', title: 'Curious Week', description: 'Complete five Learn missions this week.', target: 5, category: 'learn', metric: 'completions', reward: 60 },
  { id: 'w-range', title: 'Wide Range', description: 'Explore three different categories this week.', target: 3, metric: 'categories', reward: 40 },
  { id: 'w-create', title: 'Maker’s Week', description: 'Complete three Create missions this week.', target: 3, category: 'create', metric: 'completions', reward: 45 },
  { id: 'w-new', title: 'Something New', description: 'Try three missions you have never done before.', target: 3, metric: 'new', reward: 45 },
  { id: 'w-focus', title: 'Focus Three', description: 'Complete three Focus missions this week.', target: 3, category: 'focus', metric: 'completions', reward: 40 },
  { id: 'w-kind', title: 'Good Neighbour', description: 'Complete two Kindness missions this week.', target: 2, category: 'kindness', metric: 'completions', reward: 30 },
];

export const weeklyById = (id: string) => WEEKLY.find((w) => w.id === id);
export const weekEnd = (week: string) => addDays(week, 6);

export const weeklyProgress = (weekly: WeeklyChallenge, completions: Completion[], week: string): number => {
  const inWeek = completions.filter(
    (c) => weekKey(c.dateKey) === week && (!weekly.category || c.category === weekly.category),
  );
  if (weekly.metric === 'categories') return new Set(inWeek.map((c) => c.category)).size;
  if (weekly.metric === 'new') {
    const before = new Set(completions.filter((c) => c.dateKey < week).map((c) => c.challengeId));
    return new Set(inWeek.map((c) => c.challengeId).filter((id) => !before.has(id))).size;
  }
  return inWeek.length;
};

export type WeeklyStatus = 'available' | 'joined' | 'completed' | 'ended';

export const weeklyStatus = (weekly: WeeklyChallenge, joined: WeeklyJoin[], completions: Completion[], week: string, currentWeek: string): WeeklyStatus => {
  const isJoined = joined.some((j) => j.weeklyId === weekly.id && j.weekKey === week);
  if (isJoined && weeklyProgress(weekly, completions, week) >= weekly.target) return 'completed';
  if (week < currentWeek) return 'ended';
  return isJoined ? 'joined' : 'available';
};

export const completedWeeklyJoins = (joined: WeeklyJoin[], completions: Completion[]) =>
  joined.filter((j) => {
    const weekly = weeklyById(j.weeklyId);
    return weekly && weeklyProgress(weekly, completions, j.weekKey) >= weekly.target;
  });
