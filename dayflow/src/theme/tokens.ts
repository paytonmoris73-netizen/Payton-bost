/** DAYFLOW design tokens: "smoked glass on near-black". */
export const colors = {
  bg: '#06070B',
  bgRaised: '#0C0E15',
  glass: 'rgba(132, 146, 186, 0.09)',
  glassStrong: 'rgba(132, 146, 186, 0.15)',
  glassSolid: '#11131C',
  border: 'rgba(196, 208, 255, 0.11)',
  borderStrong: 'rgba(196, 208, 255, 0.24)',
  text: '#F4F6FF',
  textSoft: '#C3C8DA',
  textMuted: '#878DA3',
  danger: '#FF6B72',
  success: '#5BD6A2',
  warning: '#FFC65C',
  scrim: 'rgba(2, 3, 8, 0.72)',
} as const;

export const accents = {
  blue: { solid: '#5B7CFA', soft: 'rgba(91, 124, 250, 0.18)', text: '#9DB1FF' },
  violet: { solid: '#8B6CF6', soft: 'rgba(139, 108, 246, 0.19)', text: '#BCA8FF' },
} as const;
export type AccentName = keyof typeof accents;

export const eventColors = ['#5B7CFA', '#8B6CF6', '#5BD6A2', '#FFC65C', '#FF8A8F'] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const border = { hairline: 1 } as const;

export const type = {
  brand: { fontSize: 13, fontWeight: '600', letterSpacing: 4 },
  display: { fontSize: 30, fontWeight: '700', letterSpacing: -0.6, lineHeight: 36 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 16, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
  label: { fontSize: 13, fontWeight: '500' },
  caption: { fontSize: 12, fontWeight: '400' },
} as const;

export const shadow = {
  card: { boxShadow: '0px 10px 30px rgba(0, 0, 0, 0.35)' },
  accent: (color: string) => ({ boxShadow: `0px 6px 22px ${color}55` }),
} as const;

export const motion = { fast: 140, base: 240, pressScale: 0.97 } as const;

/** Content column width cap, so tablets and desktop don't stretch phone layouts. */
export const layout = { maxWidth: 640, touch: 44 } as const;
