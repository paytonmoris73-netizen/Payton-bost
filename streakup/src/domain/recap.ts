import { ACHIEVEMENTS } from './achievements';
import { toDateKey } from './dates';
import type { Reward } from './rewards';
import type { CategoryId, Completion } from './types';

export interface Recap {
  dateKey: string;
  missions: Completion[];
  points: number;
  minutes: number;
  categories: CategoryId[];
  achievements: string[];
}

/** Built entirely from records of that day. */
export const dailyRecap = (dateKey: string, completions: Completion[], ledger: Reward[], unlocked: Record<string, number | undefined>): Recap => {
  const missions = completions.filter((c) => c.dateKey === dateKey);
  return {
    dateKey,
    missions,
    points: ledger.filter((r) => r.dateKey === dateKey).reduce((n, r) => n + r.points, 0),
    minutes: missions.reduce((n, c) => n + c.minutes, 0),
    categories: [...new Set(missions.map((c) => c.category))],
    achievements: ACHIEVEMENTS.filter((a) => unlocked[a.id] && toDateKey(new Date(unlocked[a.id]!)) === dateKey).map((a) => a.name),
  };
};

export interface RecapChoices {
  missions: boolean;
  titles: boolean;
  points: boolean;
  streak: boolean;
  achievements: boolean;
}

/** Only what was switched on ends up in the shared text or image. */
export const recapLines = (recap: Recap, streak: number, show: RecapChoices): string[] => [
  ...(show.missions ? [`${recap.missions.length} ${recap.missions.length === 1 ? 'mission' : 'missions'} · ${recap.minutes} minutes`] : []),
  ...(show.titles ? recap.missions.map((m) => m.title) : []),
  ...(show.points ? [`${recap.points} points`] : []),
  ...(show.streak ? [`${streak}-day streak`] : []),
  ...(show.achievements ? recap.achievements.map((a) => `Unlocked: ${a}`) : []),
];
