import { StyleSheet, View } from 'react-native';
import { Check, Lock } from '@/components/icons';
import { Glass } from '@/components/Glass';
import { LevelBar } from '@/components/LevelBar';
import { Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { shortDate } from '@/domain/dates';
import { ACHIEVEMENT_POINTS, CIRCLE_BONUS, CUSTOM_POINTS, MAX_REWARDED_PER_DAY, NEW_CATEGORY_POINTS, TIER_POINTS } from '@/domain/rewards';
import { LEVELS_TABLE } from '@/domain/levels';
import { useRewards } from '@/store/hooks';
import { color, space } from '@/theme';

const EARN = [
  ['Quick / Standard / Stretch mission', `${TIER_POINTS.quick} / ${TIER_POINTS.standard} / ${TIER_POINTS.stretch}`],
  ['Your own challenge', String(CUSTOM_POINTS)],
  ['First time in a category', String(NEW_CATEGORY_POINTS)],
  ['Circle mission bonus', String(CIRCLE_BONUS)],
  ['Weekly mission', '30 to 60'],
  ['Achievement', `${ACHIEVEMENT_POINTS.bronze} to ${ACHIEVEMENT_POINTS.gold}`],
];

export default function Level() {
  const { points, current, ledger } = useRewards();
  return (
    <Screen>
      <Header title="Level and points" back />
      <LevelBar />
      <Section title="Levels">
        <Glass style={{ gap: space.lg }}>
          {LEVELS_TABLE.map((l) => {
            const reached = points >= l.points;
            const Icon = reached ? Check : Lock;
            return (
              <View key={l.level} style={styles.row}>
                <Icon size={18} color={reached ? color.success : color.faint} />
                <View style={{ flex: 1 }}>
                  <Text variant="label" tone={l.level === current.level ? 'violet' : 'text'}>Level {l.level} · {l.name}</Text>
                  <Text variant="caption">{l.reward}</Text>
                </View>
                <Text variant="caption">{l.points} pts</Text>
              </View>
            );
          })}
        </Glass>
      </Section>
      <Section title="How points work">
        <Glass style={{ gap: space.md }}>
          {EARN.map(([what, value]) => (
            <View key={what} style={styles.row}>
              <Text style={{ flex: 1 }}>{what}</Text>
              <Text variant="label">{value}</Text>
            </View>
          ))}
          <Text variant="caption">Up to {MAX_REWARDED_PER_DAY} missions earn points each day. Points and levels can’t be bought.</Text>
        </Glass>
      </Section>
      <Section title="History">
        <Glass style={{ gap: space.md }}>
          {ledger.length ? (
            ledger.slice(0, 40).map((r) => (
              <View key={r.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text variant="label">{r.label}</Text>
                  <Text variant="caption">{shortDate(r.dateKey)}</Text>
                </View>
                <Text variant="label" tone="success">+{r.points}</Text>
              </View>
            ))
          ) : (
            <Text>Points from your completed missions appear here.</Text>
          )}
        </Glass>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.md } });
