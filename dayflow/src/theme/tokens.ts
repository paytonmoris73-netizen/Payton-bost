/** DAYFLOW design tokens: rounded, translucent glass over near-black, one accent. */
export const colors = {
  bg: '#08090B',
  bgRaised: '#0F1013',
  glass: 'rgba(255, 255, 255, 0.065)',
  glassStrong: 'rgba(255, 255, 255, 0.11)',
  glassSolid: 'rgba(18, 20, 28, 0.94)',
  border: 'rgba(255, 255, 255, 0.12)',
  borderStrong: 'rgba(255, 255, 255, 0.2)',
  text: '#F3F4F7',
  textSoft: '#C2C5CE',
  textMuted: '#868A96',
  danger: '#FF6B72',
  success: '#5BD6A2',
  warning: '#FFC65C',
  /** Tint laid over a blur so text on it stays readable. */
  frost: 'rgba(20, 22, 32, 0.55)',
  /** Reserved for DAYFLOW Plus. */
  plus: '#E8C36A',
  plusSoft: 'rgba(232, 195, 106, 0.13)',
  plusBorder: 'rgba(232, 195, 106, 0.45)',
  scrim: 'rgba(0, 0, 0, 0.5)',
} as const;

export const accents = {
  blue: { solid: '#4C6FE8', soft: 'rgba(76, 111, 232, 0.16)', text: '#8EA6FF' },
  violet: { solid: '#7E62E0', soft: 'rgba(126, 98, 224, 0.18)', text: '#B4A1F5' },
  emerald: { solid: '#1F9D72', soft: 'rgba(31, 157, 114, 0.18)', text: '#6FDCB4' },
  rose: { solid: '#D0527A', soft: 'rgba(208, 82, 122, 0.18)', text: '#F59AB6' },
  amber: { solid: '#B9761F', soft: 'rgba(185, 118, 31, 0.2)', text: '#F1BB6B' },
} as const;
export type AccentName = keyof typeof accents;

export const eventColors = ['#5B7CFA', '#8B6CF6', '#5BD6A2', '#FFC65C', '#FF8A8F'] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 16, md: 22, lg: 30, pill: 999 } as const;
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
  card: {},
  accent: (_color: string) => ({}),
} as const;

export const motion = { fast: 140, base: 240, pressScale: 0.97 } as const;

/** Content column width cap, so tablets and desktop don't stretch phone layouts. */
export const layout = { maxWidth: 640, touch: 44 } as const;
