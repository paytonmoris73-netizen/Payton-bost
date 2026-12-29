import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { color, font } from '@/theme';
import { Text } from './Text';

/** Three rising steps ending in a spark: small wins, adding up. */
export function Mark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="su-bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#2A2250" />
          <Stop offset="1" stopColor="#101522" />
        </LinearGradient>
        <LinearGradient id="su-line" x1="8" y1="52" x2="56" y2="12" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#8B6CFF" />
          <Stop offset="1" stopColor="#A6E1FF" />
        </LinearGradient>
      </Defs>
      <Rect x="1" y="1" width="62" height="62" rx="17" fill="url(#su-bg)" stroke="rgba(255,255,255,0.16)" />
      <Path d="M13 47 H23 V36 H34 V26 H44" stroke="url(#su-line)" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx="50" cy="16" r="5" fill="#A6E1FF" />
    </Svg>
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.5 }} accessible accessibilityLabel="STREAKUP">
      <Mark size={size * 1.8} />
      <Text style={{ fontFamily: font.heavy, fontSize: size, lineHeight: size * 1.3, letterSpacing: size * 0.14, color: color.text }}>STREAKUP</Text>
    </View>
  );
}
