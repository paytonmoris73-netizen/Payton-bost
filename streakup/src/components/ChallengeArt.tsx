import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { CategoryId, Level } from '@/domain/types';
import { color } from '@/theme';
import { CATEGORY_ICONS } from './categoryIcons';

const ARCS: Record<Level, number> = { quick: 1, standard: 2, stretch: 3 };

/** The challenge emblem: its category, ringed once, twice or three times by size. */
export function ChallengeArt({ category, tier, size = 56 }: { category: CategoryId; tier: Level; size?: number }) {
  const Icon = CATEGORY_ICONS[category];
  const length = 2 * Math.PI * 45;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Circle cx="50" cy="50" r="45" fill={color.glass} stroke={color.line} strokeWidth="3" />
        <Circle
          cx="50" cy="50" r="45" fill="none" stroke={color.violet} strokeWidth="3.5" strokeLinecap="round"
          strokeDasharray={`${(length * ARCS[tier]) / 3 - 6} ${length}`} transform="rotate(-90 50 50)"
        />
      </Svg>
      <View style={{ position: 'relative' }}>
        <Icon size={size * 0.44} color={color.text} />
      </View>
    </View>
  );
}
