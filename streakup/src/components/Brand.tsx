import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { color, font } from '@/theme';
import { Text } from './Text';

/** Three solid bars stepping up: small wins, adding up. */
export function Mark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x="0.5" y="0.5" width="63" height="63" rx="15" fill="#17181D" stroke="rgba(255,255,255,0.12)" />
      <Rect x="15" y="36" width="9" height="13" rx="2" fill="#F3F3F5" />
      <Rect x="27.5" y="26" width="9" height="23" rx="2" fill="#F3F3F5" />
      <Rect x="40" y="15" width="9" height="34" rx="2" fill="#9C90F5" />
    </Svg>
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.5 }} accessible accessibilityLabel="STREAKUP">
      <Mark size={size * 1.8} />
      <Text style={{ fontFamily: font.bold, fontSize: size, lineHeight: size * 1.3, letterSpacing: size * 0.1, color: color.text }}>STREAKUP</Text>
    </View>
  );
}
