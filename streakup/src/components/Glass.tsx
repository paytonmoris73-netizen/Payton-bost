import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { color, radius } from '@/theme';

/**
 * A layered translucent surface: tint, a light reflection from the top edge and a hairline.
 * Real backdrop blur is reserved for the few surfaces that float over content (`blur`),
 * and skipped on Android, where it is costly on slower phones.
 */
export function Glass({
  children, style, blur, strong, padded = true,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  blur?: boolean;
  strong?: boolean;
  padded?: boolean;
}) {
  return (
    <View style={[styles.base, strong && styles.strong, padded && styles.padded, style]}>
      {blur && Platform.OS !== 'android' ? <BlurView intensity={36} tint="dark" style={StyleSheet.absoluteFill} /> : null}
      {blur && Platform.OS === 'android' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(18,19,27,0.94)' }]} /> : null}
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.035)', 'transparent']} locations={[0, 0.6]} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={styles.edge} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.glass,
    overflow: 'hidden',
    boxShadow: '0px 6px 20px rgba(0,0,0,0.22)',
  },
  strong: { backgroundColor: color.glassStrong, borderRadius: radius.xl },
  padded: { padding: 16 },
  edge: { position: 'absolute', top: 0, left: 14, right: 14, height: 1, backgroundColor: 'rgba(255,255,255,0.09)' },
});
