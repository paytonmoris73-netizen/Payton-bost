export type CategoryId = 'learn' | 'create' | 'focus' | 'organization' | 'movement' | 'kindness' | 'everyday';
export type Level = 'quick' | 'standard' | 'stretch';
export type Difficulty = 'easy' | 'moderate' | 'challenging';
export type Frequency = 'once' | 'daily' | 'weekdays' | 'weekly';
export type AgeBand = 'under13' | 'teen' | 'adult';
export type TimePref = 'few' | 'ten' | 'twenty' | 'flexible';

export interface LevelMission {
  mission: string;
  minutes: number;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: CategoryId;
  difficulty: Difficulty;
  minutes: number;
  frequency: Frequency;
  levels: Record<Level, LevelMission>;
  featured?: boolean;
  custom?: boolean;
  /** Custom challenges only. `pending` = waiting for moderation. */
  visibility?: 'private' | 'pending';
}

export interface Completion {
  /** `${challengeId}_${dateKey}`: one completion per challenge per day. */
  id: string;
  challengeId: string;
  title: string;
  category: CategoryId;
  level: Level;
  minutes: number;
  /** Local calendar day, YYYY-MM-DD. */
  dateKey: string;
  at: number;
  /** Circles whose weekly challenge this completion counted toward. */
  circleIds: string[];
}

export interface RestSchedule {
  /** Weekly rest days (0 = Sunday), effective from a date so history is never rewritten. */
  history: { from: string; weekdays: number[] }[];
  /** One-off rest days. */
  dates: string[];
}

export interface WeeklyJoin {
  weeklyId: string;
  weekKey: string;
}

export interface WeeklyChallenge {
  id: string;
  title: string;
  description: string;
  target: number;
  category?: CategoryId;
  /** `categories` counts distinct categories instead of completions. */
  metric: 'completions' | 'categories';
}

export interface Member {
  uid: string;
  name: string;
  color: number;
  weekKey: string;
  weekCount: number;
  /** Demo-only stand-in, never a real person. */
  sample?: boolean;
}

export type ReactionKind = 'cheer' | 'spark' | 'bravo';

export interface Reaction {
  id: string;
  from: string;
  to: string;
  kind: ReactionKind;
  at: number;
}

export interface Circle {
  id: string;
  name: string;
  appearance: number;
  code: string;
  ownerId: string;
  createdAt: number;
  weekly?: { weeklyId: string; weekKey: string };
  members: Member[];
  reactions: Reaction[];
}
