import { View } from 'react-native';
import { AVATAR_COLORS, color, font } from '@/theme';
import { Text } from './Text';

export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

export function Avatar({ name, tone, size = 42, ring }: { name: string; tone: number; size?: number; ring?: boolean }) {
  return (
    <View style={{ borderRadius: size / 2, borderWidth: ring ? 2 : 0, borderColor: color.bg }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: AVATAR_COLORS[tone % AVATAR_COLORS.length] }}>
        <Text style={{ fontFamily: font.bold, fontSize: size * 0.34, lineHeight: size * 0.46, color: '#fff' }}>{initials(name)}</Text>
      </View>
    </View>
  );
}
