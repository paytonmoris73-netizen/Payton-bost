import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { TIER_LABEL } from '@/data/categories';
import { challengePoints } from '@/domain/rewards';
import { useStore } from '@/store';
import { useDailyDrop, useToday } from '@/store/hooks';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';
import { Button, Touch } from './Button';
import { ChallengeArt } from './ChallengeArt';
import { Meta } from './ChallengeCard';
import { Glass } from './Glass';
import { MissionPanel } from './MissionPanel';
import { Text } from './Text';

/** Three sizes of mission; pick one to make it today's. */
export function DailyDrop() {
  const today = useToday();
  const { options, selected, drop } = useDailyDrop();
  const completions = useStore((s) => s.completions);
  const [preview, setPreview] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);
  const done = (id: string) => completions.some((c) => c.challengeId === id && c.dateKey === today);

  if (selected && !changing) {
    return (
      <Animated.View key={selected.id} entering={FadeInDown.duration(320)}>
        <Glass blur strong style={styles.card}>
          <View style={styles.head}>
            <View style={{ flex: 1, gap: space.sm }}>
              <Text variant="overline">The Daily Drop · {TIER_LABEL[selected.tier]}</Text>
              <Text variant="display">{selected.title}</Text>
            </View>
            <ChallengeArt category={selected.category} tier={selected.tier} size={64} />
          </View>
          <Text>{selected.description}</Text>
          <Meta challenge={selected} />
          <MissionPanel key={selected.id} challenge={selected} />
          <View style={styles.links}>
            <Button small variant="ghost" label="Details" onPress={() => router.push(`/challenge/${selected.id}`)} />
            <Button small variant="ghost" label={done(selected.id) ? 'See today’s other missions' : 'Change mission'} onPress={() => setChanging(true)} />
          </View>
        </Glass>
      </Animated.View>
    );
  }

  return (
    <Glass blur strong style={styles.card}>
      <View style={{ gap: 4 }}>
        <Text variant="overline">The Daily Drop</Text>
        <Text variant="title">Choose today’s mission</Text>
      </View>
      {options.map(({ tier, challenge }) => {
        const open = preview === challenge.id;
        return (
          <Animated.View key={tier} layout={LinearTransition.duration(220)} style={[styles.option, open && styles.optionOpen]}>
            <Touch
              onPress={() => setPreview(open ? null : challenge.id)}
              accessibilityLabel={`${TIER_LABEL[tier]}: ${challenge.title}`}
              accessibilityState={{ expanded: open }}
              aria-expanded={open}
              style={styles.head}
            >
              <ChallengeArt category={challenge.category} tier={tier} size={52} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="overline">{TIER_LABEL[tier]}{done(challenge.id) ? ' · Completed' : drop.selectedId === challenge.id ? ' · Selected' : ''}</Text>
                <Text variant="heading">{challenge.title}</Text>
                <Text variant="caption">{challenge.minutes} min · {challengePoints(challenge)} pts</Text>
              </View>
            </Touch>
            {open ? (
              <Animated.View entering={FadeIn} style={{ gap: space.md }}>
                <Text>{challenge.description}</Text>
                <Meta challenge={challenge} />
                <Text variant="label">{challenge.instructions}</Text>
                <Button
                  label="Make this my mission"
                  onPress={() => {
                    useStore.getState().selectDrop(tier);
                    setPreview(null);
                    setChanging(false);
                    toast(`${challenge.title} is today’s mission`);
                  }}
                />
              </Animated.View>
            ) : null}
          </Animated.View>
        );
      })}
      {changing ? <Button small variant="ghost" label="Keep current mission" onPress={() => setChanging(false)} /> : null}
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, padding: 20, borderColor: color.lineStrong },
  head: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  option: { gap: space.md, padding: space.md, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: 'rgba(0,0,0,0.22)' },
  optionOpen: { borderColor: color.violet },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.md },
});
