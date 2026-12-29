import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInUp, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ACHIEVEMENTS } from '@/domain/achievements';
import { useStore } from '@/store';
import { useStats } from '@/store/hooks';
import { color, space } from '@/theme';
import { Badge } from './Badge';
import { Button } from './Button';
import { Glass } from './Glass';
import { Text } from './Text';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const R = 54;
const LENGTH = 2 * Math.PI * R;
const SPARKS = 14;

function Spark({ index }: { index: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(420, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [t]);
  const angle = (Math.PI * 2 * index) / SPARKS;
  const far = index % 2 ? 108 : 86;
  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : 1 - t.value,
    transform: [{ translateX: Math.cos(angle) * (58 + far * 0.6 * t.value) }, { translateY: Math.sin(angle) * (58 + far * 0.6 * t.value) }],
  }));
  return <Animated.View style={[styles.spark, { backgroundColor: index % 3 ? color.violet : color.ice }, style]} />;
}

function Content() {
  const celebration = useStore((s) => s.celebration)!;
  const dismiss = useStore((s) => s.dismissCelebration);
  const { stats } = useStats();
  const reduced = useReducedMotion();
  const ring = useSharedValue(reduced ? 1 : 0);
  const pop = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    ring.value = withTiming(1, { duration: 620, easing: Easing.inOut(Easing.cubic) });
    pop.value = withDelay(reduced ? 0 : 480, withSpring(1, { damping: 11, stiffness: 160 }));
    if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [ring, pop, reduced]);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - ring.value) }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const earned = ACHIEVEMENTS.filter((a) => celebration.unlocked.includes(a.id));

  return (
    <View style={styles.scrim}>
      <Glass blur strong style={styles.card}>
        <View style={styles.hero}>
          {reduced ? null : Array.from({ length: SPARKS }, (_, i) => <Spark key={i} index={i} />)}
          <Svg width={128} height={128} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Defs>
              <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={color.violet} />
                <Stop offset="1" stopColor={color.ice} />
              </LinearGradient>
            </Defs>
            <Circle cx="64" cy="64" r={R} stroke="rgba(255,255,255,0.09)" strokeWidth="9" fill="none" />
            <AnimatedCircle cx="64" cy="64" r={R} stroke="url(#ring)" strokeWidth="9" strokeLinecap="round" fill="none" strokeDasharray={LENGTH} animatedProps={ringProps} />
          </Svg>
          <Animated.View style={[styles.check, checkStyle]}>
            <Check size={44} color={color.text} strokeWidth={3} />
          </Animated.View>
        </View>
        <Animated.View entering={reduced ? undefined : FadeInUp.delay(350)} style={{ alignItems: 'center', gap: 6 }}>
          <Text variant="overline" tone="ice">Mission complete</Text>
          <Text variant="title" style={{ textAlign: 'center' }}>{celebration.completion.title}</Text>
          <Text style={{ textAlign: 'center' }}>
            {stats.current > 1 ? `${stats.current}-day streak. Momentum looks good on you.` : 'A small win, banked. That counts.'}
          </Text>
        </Animated.View>
        {earned.map((a) => (
          <Animated.View key={a.id} entering={reduced ? undefined : FadeInUp.delay(600)} style={styles.earned}>
            <Badge def={a} earned size={52} />
            <View style={{ flex: 1 }}>
              <Text variant="caption" tone="faint">Achievement unlocked</Text>
              <Text variant="heading">{a.name}</Text>
            </View>
          </Animated.View>
        ))}
        <Button label="Keep it going" onPress={dismiss} style={{ alignSelf: 'stretch' }} />
      </Glass>
    </View>
  );
}

export function CelebrationHost() {
  const open = useStore((s) => !!s.celebration);
  const dismiss = useStore((s) => s.dismissCelebration);
  if (!open) return null;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={dismiss}>
      <Content />
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(4,5,8,0.8)', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  card: { width: '100%', maxWidth: 400, alignItems: 'center', gap: space.lg, padding: space.xl, backgroundColor: 'rgba(28,28,44,0.85)' },
  hero: { width: 128, height: 128, alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute' },
  spark: { position: 'absolute', width: 6, height: 6, borderRadius: 3 },
  earned: { flexDirection: 'row', alignItems: 'center', gap: space.md, alignSelf: 'stretch', padding: space.md, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)' },
});
