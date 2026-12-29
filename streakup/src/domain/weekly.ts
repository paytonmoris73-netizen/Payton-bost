import { weekKey } from './dates';
import type { Completion, WeeklyChallenge, WeeklyJoin } from './types';

export const WEEKLY: WeeklyChallenge[] = [
  { id: 'w-five', title: 'Show Up Five', description: 'Complete any five missions this week.', target: 5, metric: 'completions' },
  { id: 'w-focus', title: 'Focus Three', description: 'Complete three Focus missions this week.', target: 3, category: 'focus', metric: 'completions' },
  { id: 'w-learn', title: 'Curious Week', description: 'Complete three Learn missions this week.', target: 3, category: 'learn', metric: 'completions' },
  { id: 'w-kind', title: 'Good Neighbour', description: 'Complete two Kindness missions this week.', target: 2, category: 'kindness', metric: 'completions' },
  { id: 'w-range', title: 'Wide Range', description: 'Try three different categories this week.', target: 3, metric: 'categories' },
];

export const weeklyById = (id: string) => WEEKLY.find((w) => w.id === id);

export const weeklyProgress = (weekly: WeeklyChallenge, completions: Completion[], week: string): number => {
  const inWeek = completions.filter(
    (c) => weekKey(c.dateKey) === week && (!weekly.category || c.category === weekly.category),
  );
  return weekly.metric === 'categories' ? new Set(inWeek.map((c) => c.category)).size : inWeek.length;
};

export const completedWeeklies = (joined: WeeklyJoin[], completions: Completion[]): number =>
  joined.filter((j) => {
    const weekly = weeklyById(j.weeklyId);
    return weekly && weeklyProgress(weekly, completions, j.weekKey) >= weekly.target;
  }).length;
