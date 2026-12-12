export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

export function rarityRank(r: Rarity): number {
  return RARITY_ORDER.indexOf(r);
}

export interface RarityTheme {
  label: string;
  /** Hex color used for borders, glows, text accents in the UI. */
  color: string;
  /** Soft background tint for cards. */
  tint: string;
  /** Intensity of the idle glow/particle sparkle on inventory cards (0-1). */
  glowIntensity: number;
}

export const RARITY_THEME: Record<Rarity, RarityTheme> = {
  common: { label: 'Common', color: '#9fb4c7', tint: 'rgba(159,180,199,0.12)', glowIntensity: 0.08 },
  uncommon: { label: 'Uncommon', color: '#4ade80', tint: 'rgba(74,222,128,0.14)', glowIntensity: 0.18 },
  rare: { label: 'Rare', color: '#38bdf8', tint: 'rgba(56,189,248,0.16)', glowIntensity: 0.3 },
  epic: { label: 'Epic', color: '#a78bfa', tint: 'rgba(167,139,250,0.18)', glowIntensity: 0.45 },
  legendary: { label: 'Legendary', color: '#fbbf24', tint: 'rgba(251,191,36,0.2)', glowIntensity: 0.65 },
  mythic: { label: 'Mythic', color: '#fb7185', tint: 'rgba(251,113,133,0.22)', glowIntensity: 0.85 },
};
