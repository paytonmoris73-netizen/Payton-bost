export function xpForPlayerLevel(level: number): number {
  // Cumulative XP required to reach `level` (level 1 = 0 XP, the starting level).
  const n = level - 1;
  return Math.round(60 * n * n + 40 * n);
}

export function playerLevelFromXp(totalXp: number): { level: number; xpIntoLevel: number; xpForNextLevel: number } {
  let level = 1;
  while (xpForPlayerLevel(level + 1) <= totalXp && level < 60) level++;
  const floor = xpForPlayerLevel(level);
  const ceil = xpForPlayerLevel(level + 1);
  return { level, xpIntoLevel: totalXp - floor, xpForNextLevel: ceil - floor };
}

export const MASTERY_XP_PER_LEVEL = 150;
export const MASTERY_MAX_LEVEL = 10;

export function masteryLevelFromXp(xp: number): number {
  return Math.min(MASTERY_MAX_LEVEL, Math.floor(xp / MASTERY_XP_PER_LEVEL));
}

export function masteryProgress(xp: number): { level: number; xpIntoLevel: number; xpForNextLevel: number } {
  const level = masteryLevelFromXp(xp);
  const xpIntoLevel = xp - level * MASTERY_XP_PER_LEVEL;
  return { level, xpIntoLevel, xpForNextLevel: MASTERY_XP_PER_LEVEL };
}

export const XP_PER_HIT = 4;
export const XP_PER_KILL = 35;
export const MASTERY_XP_PER_HIT = 3;
export const MASTERY_XP_PER_KILL = 25;
