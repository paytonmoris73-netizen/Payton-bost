import { Text as RNText, type TextProps } from 'react-native';
import { color, font } from '@/theme';

const variants = {
  display: { fontFamily: font.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.8 },
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4 },
  heading: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: font.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
} as const;

export type TextVariant = keyof typeof variants;

export function Text({ variant = 'body', tone, style, ...props }: TextProps & { variant?: TextVariant; tone?: keyof typeof color }) {
  const fallback = variant === 'body' || variant === 'caption' || variant === 'overline' ? color.dim : color.text;
  return (
    <RNText
      maxFontSizeMultiplier={1.4}
      accessibilityRole={variant === 'title' || variant === 'display' ? 'header' : undefined}
      {...props}
      style={[variants[variant], { color: tone ? color[tone] : fallback }, style]}
    />
  );
}
