import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useAccent } from '@/state/session';

const GLOWS = [
  { x: '0%', y: '0%', r: '70%', strength: 0.26 },
  { x: '100%', y: '38%', r: '60%', strength: 0.16 },
  { x: '15%', y: '100%', r: '65%', strength: 0.14 },
];

/** Soft accent light behind each screen, so the translucent surfaces read as glass. */
export function Backdrop() {
  const accent = useAccent();
  const id = useId().replace(/\W/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        {GLOWS.map((g, i) => (
          <RadialGradient key={i} id={`${id}${i}`} cx={g.x} cy={g.y} r={g.r} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={accent.solid} stopOpacity={g.strength} />
            <Stop offset="1" stopColor={accent.solid} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {GLOWS.map((_, i) => <Rect key={i} width="100%" height="100%" fill={`url(#${id}${i})`} />)}
    </Svg>
  );
}
