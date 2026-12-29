import { router } from 'expo-router';
import { Check, CircleCheck, Play } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { categoryById, LEVELS } from '@/data/categories';
import type { Challenge, Level } from '@/domain/types';
import { useStore } from '@/store';
import { useToday } from '@/store/hooks';
import { color, space } from '@/theme';
import { Button } from './Button';
import { CategoryTile, Meta } from './ChallengeCard';
import { Segmented } from './Controls';
import { Glass } from './Glass';
import { Text } from './Text';

function Elapsed({ since, target }: { since: number; target: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  return (
    <Text variant="caption" tone="ice">
      In progress · {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')} of about {target} min
    </Text>
  );
}

/** Pick a level, begin, complete. Used by the Daily Drop and the challenge detail screen. */
export function MissionControls({ challenge }: { challenge: Challenge }) {
  const today = useToday();
  const done = useStore((s) => s.completions.find((c) => c.challengeId === challenge.id && c.dateKey === today));
  const active = useStore((s) => s.active.find((a) => a.challengeId === challenge.id));
  const [picked, setPicked] = useState<Level>('standard');
  const level = done?.level ?? active?.level ?? picked;
  const mission = challenge.levels[level];
  const { begin, complete, abandon } = useStore.getState();

  return (
    <View style={{ gap: space.md }}>
      <Segmented
        options={LEVELS}
        value={level}
        onChange={(v) => {
          if (done) return;
          setPicked(v);
          if (active) begin(challenge.id, v);
        }}
      />
      <Animated.View key={level} entering={FadeIn.duration(220)} style={styles.mission}>
        <Text variant="overline" tone="faint">Your mission · {mission.minutes} min</Text>
        <Text variant="heading" style={{ fontSize: 18, lineHeight: 26 }}>{mission.mission}</Text>
      </Animated.View>
      {done ? (
        <View style={styles.done} accessibilityRole="summary">
          <CircleCheck size={22} color={color.success} />
          <Text variant="heading" tone="success">Completed today</Text>
        </View>
      ) : active ? (
        <>
          <Elapsed since={active.startedAt} target={mission.minutes} />
          <Button icon={Check} label="Complete mission" onPress={() => complete(challenge.id, level)} />
          <Button variant="ghost" small label="Not now" onPress={() => abandon(challenge.id)} />
        </>
      ) : (
        <Button icon={Play} label="Begin mission" onPress={() => begin(challenge.id, level)} />
      )}
    </View>
  );
}

export function DailyDropCard({ challenge }: { challenge: Challenge }) {
  const category = categoryById(challenge.category);
  return (
    <Glass blur strong tint={category.tint} style={styles.card}>
      <View style={styles.head}>
        <View style={{ flex: 1, gap: space.sm }}>
          <Text variant="overline" tone="violet">The Daily Drop</Text>
          <Text variant="display">{challenge.title}</Text>
        </View>
        <CategoryTile category={challenge.category} size={56} />
      </View>
      <Text>{challenge.description}</Text>
      <Meta challenge={challenge} />
      <MissionControls key={challenge.id} challenge={challenge} />
      <Button small variant="ghost" label="Details and sharing" onPress={() => router.push(`/challenge/${challenge.id}`)} />
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, padding: 20, borderColor: 'rgba(185,166,255,0.28)', boxShadow: '0px 18px 48px rgba(60,40,150,0.28)' },
  head: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  mission: { gap: 6, padding: space.lg, borderRadius: 14, backgroundColor: 'rgba(8,9,14,0.42)', borderWidth: 1, borderColor: color.line },
  done: { flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 12, backgroundColor: 'rgba(143,227,181,0.1)' },
});
