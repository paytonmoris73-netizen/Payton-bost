import { Flame, Moon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { DAY_INITIALS, dayName, dayOfWeek } from '@/domain/dates';
import type { StreakStats, WeekMomentum } from '@/domain/streaks';
import { color, space } from '@/theme';
import { ProgressBar } from './Controls';
import { Glass } from './Glass';
import { Text } from './Text';

export function WeekDots({ week }: { week: WeekMomentum }) {
  return (
    <View style={styles.week}>
      {week.days.map((d) => (
        <View key={d.key} style={styles.day} accessible accessibilityLabel={`${dayName(dayOfWeek(d.key))}: ${d.active ? `${d.count} completed` : d.rest ? 'rest day' : d.future ? 'upcoming' : 'no activity'}`}>
          <Text variant="caption" tone={d.today ? 'text' : 'faint'}>{DAY_INITIALS[dayOfWeek(d.key)]}</Text>
          <View style={[styles.dot, d.active && styles.dotOn, d.today && !d.active && styles.dotToday]}>
            {d.rest && !d.active ? <Moon size={12} color={color.ice} /> : d.active ? <Flame size={13} color={color.onAccent} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

export function Momentum({ stats, week }: { stats: StreakStats; week: WeekMomentum }) {
  return (
    <Glass style={{ gap: space.lg }}>
      <View style={styles.top}>
        <View>
          <Text variant="overline" tone="faint">Active streak</Text>
          <Text variant="display">{stats.current} <Text variant="label" tone="dim">{stats.current === 1 ? 'day' : 'days'}</Text></Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text variant="overline" tone="faint">Lifetime</Text>
          <Text variant="display">{stats.total} <Text variant="label" tone="dim">done</Text></Text>
        </View>
      </View>
      <WeekDots week={week} />
      <View style={{ gap: 6 }}>
        <ProgressBar value={week.rate} />
        <Text variant="caption">{week.activeDays} of {week.plannedDays} planned days this week</Text>
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6 },
  dot: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: color.line },
  dotOn: { backgroundColor: color.violet, borderColor: color.violet },
  dotToday: { borderColor: color.ice, borderWidth: 1.5 },
});
