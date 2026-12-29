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
  /** Badge artwork: polygon sides and two gradient stops. */
  sides: number;
  colors: [string, string];
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_step', name: 'First Step', requirement: 'Complete your first mission', target: 1, sides: 3, colors: ['#B9A6FF', '#6C4BF4'] },
  { id: 'three_in_a_row', name: 'Three in a Row', requirement: 'Build a three-day streak', target: 3, sides: 6, colors: ['#9BE3FF', '#3B7BF6'] },
  { id: 'week_builder', name: 'Week Builder', requirement: 'Complete a weekly challenge', target: 1, sides: 4, colors: ['#C7F0DB', '#2E9E83'] },
  { id: 'explorer', name: 'Explorer', requirement: 'Try four different categories', target: 4, sides: 8, colors: ['#FFD9A8', '#D9773B'] },
  { id: 'team_player', name: 'Team Player', requirement: 'Complete a mission for a Circle challenge', target: 1, sides: 5, colors: ['#FFC2DD', '#B9478F'] },
  { id: 'seven_strong', name: 'Seven Strong', requirement: 'Build a seven-day streak', target: 7, sides: 7, colors: ['#D5CBFF', '#3F6FE0'] },
  { id: 'maker', name: 'Maker', requirement: 'Create your own challenge', target: 1, sides: 4, colors: ['#F1E6A6', '#A98B22'] },
  { id: 'consistency', name: 'Consistency', requirement: 'Complete 30 missions, at any pace', target: 30, sides: 12, colors: ['#E8F1FF', '#7C5CFF'] },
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
