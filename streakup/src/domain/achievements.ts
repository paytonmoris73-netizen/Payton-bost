import { streakStats } from './streaks';
import { completedWeeklyJoins } from './weekly';
import type { CategoryId, Completion, RestSchedule, WeeklyJoin } from './types';

export type AchievementId =
  | 'first_step' | 'three_in_a_row' | 'week_builder' | 'explorer' | 'team_player' | 'seven_strong' | 'maker' | 'consistency'
  | 'first_ten' | 'creative_mind' | 'curious_mind' | 'deep_focus' | 'kind_heart' | 'momentum' | 'all_rounder' | 'fifty_strong';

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
  { id: 'maker', name: 'Maker', requirement: 'Create your own challenge', target: 1, metal: 'bronze' },
  { id: 'first_ten', name: 'First Ten', requirement: 'Complete ten missions', target: 10, metal: 'bronze' },
  { id: 'week_builder', name: 'Week Builder', requirement: 'Finish a weekly mission', target: 1, metal: 'silver' },
  { id: 'explorer', name: 'Explorer', requirement: 'Try four different categories', target: 4, metal: 'silver' },
  { id: 'team_player', name: 'Team Player', requirement: 'Complete a mission for a Circle', target: 1, metal: 'silver' },
  { id: 'creative_mind', name: 'Creative Mind', requirement: 'Complete five Create missions', target: 5, metal: 'silver' },
  { id: 'curious_mind', name: 'Curious Mind', requirement: 'Complete five Learn missions', target: 5, metal: 'silver' },
  { id: 'deep_focus', name: 'Deep Focus', requirement: 'Complete five Focus missions', target: 5, metal: 'silver' },
  { id: 'kind_heart', name: 'Kind Heart', requirement: 'Complete five Kindness missions', target: 5, metal: 'silver' },
  { id: 'seven_strong', name: 'Seven Strong', requirement: 'Build a seven-day streak', target: 7, metal: 'gold' },
  { id: 'momentum', name: 'Momentum', requirement: 'Build a fourteen-day streak', target: 14, metal: 'gold' },
  { id: 'all_rounder', name: 'All-Rounder', requirement: 'Try all seven categories', target: 7, metal: 'gold' },
  { id: 'consistency', name: 'Consistency', requirement: 'Complete 30 missions, at any pace', target: 30, metal: 'gold' },
  { id: 'fifty_strong', name: 'Fifty Strong', requirement: 'Complete 50 missions', target: 50, metal: 'gold' },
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
  const categories = new Set(input.completions.map((c) => c.category)).size;
  const inCategory = (id: CategoryId) => input.completions.filter((c) => c.category === id).length;
  return {
    first_step: total,
    three_in_a_row: best,
    maker: input.customCount,
    first_ten: total,
    week_builder: completedWeeklyJoins(input.joinedWeekly, input.completions).length,
    explorer: categories,
    team_player: input.completions.filter((c) => c.circleIds.length > 0).length,
    creative_mind: inCategory('create'),
    curious_mind: inCategory('learn'),
    deep_focus: inCategory('focus'),
    kind_heart: inCategory('kindness'),
    seven_strong: best,
    momentum: best,
    all_rounder: categories,
    consistency: total,
    fifty_strong: total,
  };
};

/** Ids that qualify now but are not yet recorded. Recorded unlocks are never removed. */
export const newlyUnlocked = (input: AchievementInput, unlocked: Record<string, number>): AchievementId[] => {
  const progress = achievementProgress(input);
  return ACHIEVEMENTS.filter((a) => !unlocked[a.id] && progress[a.id] >= a.target).map((a) => a.id);
};
