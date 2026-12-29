import { streakStats } from './streaks';
import { completedWeeklies } from './weekly';
import type { Completion, RestSchedule, WeeklyJoin } from './types';

export type AchievementId =
  | 'first_step' | 'three_in_a_row' | 'week_builder' | 'explorer'
  | 'team_player' | 'seven_strong' | 'maker' | 'consistency';

export interface AchievementDef {
  id: AchievementId;
  name: string;
  requirement: string;
  target: number;
  /** Medal finish, roughly by how much it takes to earn. */
  metal: 'bronze' | 'silver' | 'gold';
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_step', name: 'First Step', requirement: 'Complete your first mission', target: 1, metal: 'bronze' },
  { id: 'three_in_a_row', name: 'Three in a Row', requirement: 'Build a three-day streak', target: 3, metal: 'bronze' },
  { id: 'week_builder', name: 'Week Builder', requirement: 'Complete a weekly challenge', target: 1, metal: 'silver' },
  { id: 'explorer', name: 'Explorer', requirement: 'Try four different categories', target: 4, metal: 'silver' },
  { id: 'team_player', name: 'Team Player', requirement: 'Complete a mission for a Circle challenge', target: 1, metal: 'silver' },
  { id: 'seven_strong', name: 'Seven Strong', requirement: 'Build a seven-day streak', target: 7, metal: 'gold' },
  { id: 'maker', name: 'Maker', requirement: 'Create your own challenge', target: 1, metal: 'bronze' },
  { id: 'consistency', name: 'Consistency', requirement: 'Complete 30 missions, at any pace', target: 30, metal: 'gold' },
];

export interface AchievementInput {
  completions: Completion[];
  rest: RestSchedule;
  joinedWeekly: WeeklyJoin[];
  customCount: number;
  today: string;
}

export const achievementProgress = (input: AchievementInput): Record<AchievementId, number> => {
  const { best, total } = streakStats(input.completions, input.rest, input.today);
  return {
    first_step: total,
    three_in_a_row: best,
    week_builder: completedWeeklies(input.joinedWeekly, input.completions),
    explorer: new Set(input.completions.map((c) => c.category)).size,
    team_player: input.completions.filter((c) => c.circleIds.length > 0).length,
    seven_strong: best,
    maker: input.customCount,
    consistency: total,
  };
};

/** Ids that qualify now but are not yet recorded. Recorded unlocks are never removed. */
export const newlyUnlocked = (input: AchievementInput, unlocked: Record<string, number>): AchievementId[] => {
  const progress = achievementProgress(input);
  return ACHIEVEMENTS.filter((a) => !unlocked[a.id] && progress[a.id] >= a.target).map((a) => a.id);
};
