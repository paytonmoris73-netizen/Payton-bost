export interface LevelDef {
  level: number;
  name: string;
  points: number;
  /** A cosmetic unlock. Nothing here can be bought or changes how anyone ranks. */
  reward: string;
}

export const LEVELS_TABLE: LevelDef[] = [
  { level: 1, name: 'Starter', points: 0, reward: 'Graphite, Indigo and Slate share cards' },
  { level: 2, name: 'Explorer', points: 100, reward: 'Teal avatar colour' },
  { level: 3, name: 'Builder', points: 300, reward: 'Forest share card' },
  { level: 4, name: 'Achiever', points: 700, reward: 'Copper avatar colour' },
  { level: 5, name: 'Consistent', points: 1400, reward: 'Plum share card' },
  { level: 6, name: 'Momentum Master', points: 2500, reward: 'Gold-edged share cards' },
];

export const levelFor = (points: number) => {
  const current = [...LEVELS_TABLE].reverse().find((l) => points >= l.points)!;
  const next = LEVELS_TABLE.find((l) => l.level === current.level + 1) ?? null;
  return {
    current,
    next,
    toNext: next ? next.points - points : 0,
    progress: next ? (points - current.points) / (next.points - current.points) : 1,
  };
};
