import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { color, font, radius } from '@/theme';
import { Text } from './Text';

export const tap = () => {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
};

export function Touch({ style, onPress, children, ...props }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      onPress={(e) => {
        tap();
        onPress?.(e);
      }}
      style={({ pressed }) => [style, pressed && { opacity: 0.72, transform: [{ scale: 0.985 }] }]}
    >
      {children}
    </Pressable>
  );
}

export function Button({
  label, onPress, icon: Icon, variant = 'primary', disabled, busy, style, small,
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const fg = variant === 'primary' ? color.onAccent : variant === 'danger' ? color.danger : variant === 'ghost' ? color.violet : color.text;
  const off = disabled || busy;
  return (
    <Touch
      onPress={onPress}
      disabled={off}
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy }}
      style={[styles.base, small && styles.small, variant === 'secondary' && styles.secondary, variant === 'danger' && styles.danger, off && { opacity: 0.45 }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={['#C2B3FF', '#93D5FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      ) : null}
      <View style={styles.row}>
        {busy ? <ActivityIndicator size="small" color={fg} /> : Icon ? <Icon size={small ? 15 : 18} color={fg} strokeWidth={2.2} /> : null}
        <Text variant="label" style={{ color: fg, fontFamily: font.bold, fontSize: small ? 13 : 15 }}>{label}</Text>
      </View>
    </Touch>
  );
}

export function IconButton({ icon: Icon, label, onPress, active, badge }: { icon: LucideIcon; label: string; onPress: () => void; active?: boolean; badge?: boolean }) {
  return (
    <Touch onPress={onPress} accessibilityLabel={label} style={styles.icon} hitSlop={6}>
      <Icon size={20} color={active ? color.violet : color.text} fill={active ? color.violet : 'none'} />
      {badge ? <View style={styles.badge} /> : null}
    </Touch>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  small: { minHeight: 36, paddingHorizontal: 12, borderRadius: radius.sm + 2 },
  secondary: { backgroundColor: color.glassStrong, borderWidth: 1, borderColor: color.line },
  danger: { borderWidth: 1, borderColor: 'rgba(255,143,158,0.35)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 42, height: 42, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.glass, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: color.ice },
});
