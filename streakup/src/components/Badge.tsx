import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import type { AchievementDef, AchievementId } from '@/domain/achievements';
import { CalendarCheck, Compass, Flame, InfinityIcon, Mountain, PenTool, Footprints, Users, Trophy, Palette, BookOpen, Crosshair, HeartHandshake, Sparkles, Award, Sparkle, type AppIcon } from './icons';

const ICONS: Record<AchievementId, AppIcon> = {
  first_step: Footprints,
  three_in_a_row: Flame,
  week_builder: CalendarCheck,
  explorer: Compass,
  team_player: Users,
  seven_strong: Mountain,
  maker: PenTool,
  consistency: InfinityIcon,
  first_ten: Trophy,
  creative_mind: Palette,
  curious_mind: BookOpen,
  deep_focus: Crosshair,
  kind_heart: HeartHandshake,
  momentum: Sparkles,
  all_rounder: Award,
  fifty_strong: Sparkle,
};

const METALS = {
  bronze: ['#D8B49A', '#7D5841'],
  silver: ['#E4E6EB', '#7C808C'],
  gold: ['#E6D3A0', '#8A7234'],
  locked: ['#383A42', '#24262C'],
} as const;

export function Badge({ def, earned, size = 76 }: { def: AchievementDef; earned: boolean; size?: number }) {
  const Icon = ICONS[def.id];
  const metal = earned ? def.metal : 'locked';
  const id = `medal-${def.id}-${metal}`;
  const [light, dark] = METALS[metal];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`${def.name}, ${earned ? 'earned' : 'locked'}`}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={light} />
            <Stop offset="1" stopColor={dark} />
          </LinearGradient>
        </Defs>
        <Circle cx="50" cy="50" r="48" fill={`url(#${id})`} />
        <Circle cx="50" cy="50" r="42" fill="#17181D" />
        <Circle cx="50" cy="50" r="36" fill="none" stroke={light} strokeOpacity="0.35" strokeWidth="1" />
      </Svg>
      {/* Positioned so it paints above the absolutely-placed artwork on web. */}
      <View style={{ position: 'relative' }}>
        <Icon size={size * 0.38} color={earned ? light : '#6B6E78'} weight={earned ? 'fill' : 'regular'} />
      </View>
    </View>
  );
}
