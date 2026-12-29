import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { color } from '@/theme';

/** Soft ambient light behind the glass, so translucency has something to reveal. */
export const Background = memo(function Background() {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color.bg }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="violet" cx="92%" cy="6%" r="62%">
            <Stop offset="0" stopColor="#7056E8" stopOpacity="0.13" />
            <Stop offset="1" stopColor="#7056E8" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="ice" cx="0%" cy="48%" r="55%">
            <Stop offset="0" stopColor="#3D8FCB" stopOpacity="0.08" />
            <Stop offset="1" stopColor="#3D8FCB" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#violet)" />
        <Rect width="100%" height="100%" fill="url(#ice)" />
      </Svg>
    </View>
  );
});
