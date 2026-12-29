import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Badge } from '@/components/Badge';
import { Button, Touch } from '@/components/Button';
import { ProgressBar } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { achievementProgress, ACHIEVEMENTS, type AchievementId } from '@/domain/achievements';
import { shortDate, toDateKey } from '@/domain/dates';
import { useStore } from '@/store';
import { useToday } from '@/store/hooks';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';

export default function Achievements() {
  const today = useToday();
  const completions = useStore((s) => s.completions);
  const rest = useStore((s) => s.rest);
  const joinedWeekly = useStore((s) => s.joinedWeekly);
  const customCount = useStore((s) => s.custom.length);
  const unlocked = useStore((s) => s.unlocked);
  const seen = useStore((s) => s.seenAchievements);
  // Marked on leaving, so "new" stays visible while you look.
  useEffect(() => () => useStore.getState().markAchievementsSeen(), []);
  const showcase = useStore((s) => s.profile.showcase);
  const [open, setOpen] = useState<AchievementId | null>(null);
  const progress = achievementProgress({ completions, rest, joinedWeekly, customCount, today });

  const toggleShowcase = (id: AchievementId) => {
    if (showcase.includes(id)) useStore.getState().updateProfile({ showcase: showcase.filter((x) => x !== id) });
    else if (showcase.length >= 3) toast('Your showcase holds three badges');
    else useStore.getState().updateProfile({ showcase: [...showcase, id] });
  };

  return (
    <Screen>
      <Header title="Achievements" subtitle={`${Object.keys(unlocked).length} of ${ACHIEVEMENTS.length} collected. Earned badges are permanent.`} back />
      <View style={styles.grid}>
        {ACHIEVEMENTS.map((a, i) => {
          const earned = unlocked[a.id];
          const value = Math.min(a.target, earned ? a.target : progress[a.id]);
          return (
            <Animated.View key={a.id} entering={FadeInDown.delay(i * 45)} style={styles.cell}>
              <Touch onPress={() => setOpen(open === a.id ? null : a.id)} accessibilityLabel={`${a.name}. ${a.requirement}`}>
                <Glass style={[styles.card, !!earned && !seen.includes(a.id) && styles.fresh]}>
                  {earned && !seen.includes(a.id) ? <Text variant="overline" tone="ice">New</Text> : null}
                  <Animated.View entering={earned ? ZoomIn.delay(150 + i * 45) : undefined}>
                    <Badge def={a} earned={!!earned} />
                  </Animated.View>
                  <Text variant="heading" style={{ textAlign: 'center' }}>{a.name}</Text>
                  <Text variant="caption" style={{ textAlign: 'center', minHeight: 32 }}>{a.requirement}</Text>
                  {earned ? (
                    <Text variant="caption" tone="success">Earned {shortDate(toDateKey(new Date(earned)))}</Text>
                  ) : (
                    <View style={{ alignSelf: 'stretch', gap: 4 }}>
                      <ProgressBar value={value / a.target} />
                      <Text variant="caption" tone="faint" style={{ textAlign: 'center' }}>{value} of {a.target}</Text>
                    </View>
                  )}
                  {open === a.id && earned ? (
                    <Button small variant="secondary" label={showcase.includes(a.id) ? 'Remove from showcase' : 'Showcase'} onPress={() => toggleShowcase(a.id)} />
                  ) : null}
                </Glass>
              </Touch>
            </Animated.View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  cell: { flexBasis: '45%', flexGrow: 1 },
  card: { alignItems: 'center', gap: space.sm },
  fresh: { borderColor: color.ice },
});
