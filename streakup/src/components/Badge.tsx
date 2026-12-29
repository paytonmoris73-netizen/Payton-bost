import { BookOpen, Compass, Flame, Footprints, Infinity as InfinityIcon, PenTool, Users, CalendarCheck } from 'lucide-react-native';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';
import type { AchievementDef, AchievementId } from '@/domain/achievements';

const ICONS: Record<AchievementId, typeof Flame> = {
  first_step: Footprints,
  three_in_a_row: Flame,
  week_builder: CalendarCheck,
  explorer: Compass,
  team_player: Users,
  seven_strong: BookOpen,
  maker: PenTool,
  consistency: InfinityIcon,
};

const polygon = (sides: number, r: number) =>
  Array.from({ length: sides }, (_, i) => {
    const a = (Math.PI * 2 * i) / sides - Math.PI / 2 + (sides === 4 ? Math.PI / 4 : 0);
    return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  }).join(' ');

export function Badge({ def, earned, size = 76 }: { def: AchievementDef; earned: boolean; size?: number }) {
  const Icon = ICONS[def.id];
  const id = `badge-${def.id}-${earned ? 1 : 0}`;
  const [a, b] = earned ? def.colors : ['#3A3D4D', '#23252F'];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`${def.name}, ${earned ? 'earned' : 'locked'}`}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
        </Defs>
        <Polygon points={polygon(def.sides, 46)} fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth="6" strokeLinejoin="round" />
        <Polygon points={polygon(def.sides, 33)} fill="rgba(10,11,15,0.5)" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" strokeLinejoin="round" />
      </Svg>
      {/* Positioned so it paints above the absolutely-placed artwork on web. */}
      <View style={{ position: 'relative' }}>
        <Icon size={size * 0.3} color={earned ? '#FFFFFF' : '#767B91'} strokeWidth={2.2} />
      </View>
    </View>
  );
}
