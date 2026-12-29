import * as Haptics from 'expo-haptics';
import { Check, ThumbsDown, ThumbsUp } from '@/components/icons';
import { useEffect } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInUp, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { ACHIEVEMENTS } from '@/domain/achievements';
import { useStore } from '@/store';
import { color, space } from '@/theme';
import { Badge } from './Badge';
import { Button, IconButton } from './Button';
import { Glass } from './Glass';
import { Text } from './Text';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const R = 54;
const LENGTH = 2 * Math.PI * R;

function Content() {
  const celebration = useStore((s) => s.celebration)!;
  const dismiss = useStore((s) => s.dismissCelebration);
  const vote = useStore((s) => s.feedback[celebration.completion.challengeId]);
  const canShare = useStore((s) => s.profile.ageBand !== 'under13');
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
      <ScrollView style={{ alignSelf: 'stretch' }} contentContainerStyle={styles.scroll}>
      <Glass blur strong style={styles.card}>
        <View style={styles.hero}>
          <Svg width={128} height={128} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle cx="64" cy="64" r={R} stroke="rgba(255,255,255,0.09)" strokeWidth="6" fill="none" />
            <AnimatedCircle cx="64" cy="64" r={R} stroke={color.text} strokeWidth="6" strokeLinecap="round" fill="none" strokeDasharray={LENGTH} animatedProps={ringProps} />
          </Svg>
          <Animated.View style={[styles.check, checkStyle]}>
            <Check size={44} color={color.text} weight="bold" />
          </Animated.View>
        </View>
        <Animated.View entering={reduced ? undefined : FadeInUp.delay(350)} style={{ alignItems: 'center', gap: 6 }}>
          <Text variant="overline">Mission complete</Text>
          <Text variant="title" style={{ textAlign: 'center' }}>{celebration.completion.title}</Text>
          <View style={styles.figures}>
            <View style={styles.figure}>
              <Text variant="title">+{celebration.points}</Text>
              <Text variant="caption">{celebration.points ? 'points' : 'daily points limit reached'}</Text>
            </View>
            <View style={styles.figure}>
              <Text variant="title">{celebration.streak}</Text>
              <Text variant="caption">day streak</Text>
            </View>
          </View>
          {celebration.level ? <Text variant="label" tone="ice">New level: {celebration.level}</Text> : null}
          {celebration.weekly.map((w) => <Text key={w} variant="label" tone="success">Weekly mission complete: {w}</Text>)}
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
        <View style={styles.vote}>
          <Text variant="caption">More like this?</Text>
          {([[1, ThumbsUp, 'More like this'], [-1, ThumbsDown, 'Fewer like this']] as const).map(([v, Icon, label]) => (
            <IconButton key={v} icon={Icon} label={label} active={vote === v} onPress={() => useStore.getState().sendFeedback(celebration.completion.challengeId, v)} />
          ))}
        </View>
        <Button label="Back to Today" onPress={() => { dismiss(); router.navigate('/today'); }} style={{ alignSelf: 'stretch' }} />
        {canShare ? <Button variant="ghost" small label="Share today’s recap" onPress={() => { dismiss(); router.push('/recap'); }} /> : null}
      </Glass>
      </ScrollView>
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
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  figures: { flexDirection: 'row', gap: 40, marginTop: space.sm },
  figure: { alignItems: 'center' },
  vote: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  earned: { flexDirection: 'row', alignItems: 'center', gap: space.md, alignSelf: 'stretch', padding: space.md, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)' },
});
