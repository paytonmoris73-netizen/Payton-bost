import { RARITY_THEME, type Rarity } from '@splashdown/shared';

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  const theme = RARITY_THEME[rarity];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '0.07em',
        color: theme.color,
        background: theme.tint,
        border: `1px solid ${theme.color}55`,
      }}
    >
      {theme.label.toUpperCase()}
    </span>
  );
}
