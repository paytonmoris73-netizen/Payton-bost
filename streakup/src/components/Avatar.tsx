import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { AVATAR_GRADIENTS, color, font } from '@/theme';
import { Text } from './Text';

export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

export function Avatar({ name, tone, size = 42, ring }: { name: string; tone: number; size?: number; ring?: boolean }) {
  return (
    <View style={{ borderRadius: size / 2, borderWidth: ring ? 2 : 0, borderColor: color.bg }}>
      <LinearGradient
        colors={AVATAR_GRADIENTS[tone % AVATAR_GRADIENTS.length]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ fontFamily: font.heavy, fontSize: size * 0.34, lineHeight: size * 0.46, color: '#fff' }}>{initials(name)}</Text>
      </LinearGradient>
    </View>
  );
}
