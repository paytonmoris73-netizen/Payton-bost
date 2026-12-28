import { StyleSheet, Text, View } from 'react-native';
import { Card, Header, Screen, text } from '@/components/ui';
import { addDays, fromKey, toKey, WEEKDAYS } from '@/logic/dates';
import { isOverdue } from '@/logic/tasks';
import { useData } from '@/state/data';
import { useAccent } from '@/state/session';
import { useNow } from '@/state/useNow';
import { colors, space, type } from '@/theme/tokens';

export default function Insights() {
  const today = toKey(useNow());
  const accent = useAccent();
  const { items: tasks } = useData('tasks');
  const { items: notes } = useData('notes');
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const counts = week.map((d) => tasks.filter((t) => t.completedAt && toKey(new Date(t.completedAt)) === d).length);
  const max = Math.max(1, ...counts);
  const stats: [string, number][] = [
    ['Open tasks', tasks.filter((t) => !t.done).length],
    ['Overdue', tasks.filter((t) => isOverdue(t, today)).length],
    ['Notes', notes.length],
  ];
  return (
    <Screen>
      <Header title="Insights" back />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {stats.map(([label, value]) => (
          <Card key={label} style={{ flex: 1 }}>
            <Text style={[type.display, { color: colors.text }]}>{value}</Text>
            <Text style={text.caption}>{label}</Text>
          </Card>
        ))}
      </View>
      <Card>
        <Text style={text.heading}>Tasks completed, last 7 days</Text>
        <View style={s.chart}>
          {week.map((d, i) => (
            <View key={d} style={s.column} accessibilityLabel={`${WEEKDAYS[fromKey(d).getDay()]}: ${counts[i]}`}>
              <Text style={text.caption}>{counts[i]}</Text>
              <View style={[s.bar, { height: 4 + (counts[i] / max) * 90, backgroundColor: counts[i] ? accent.solid : colors.border }]} />
              <Text style={text.caption}>{WEEKDAYS[fromKey(d).getDay()][0]}</Text>
            </View>
          ))}
        </View>
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  column: { flex: 1, alignItems: 'center', gap: space.xs },
  bar: { width: '70%', borderRadius: 4 },
});
