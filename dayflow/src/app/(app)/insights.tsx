import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Chip, Empty, Header, Progress, Row, Screen, Section, Wrap, text } from '@/components/ui';
import { formatLong, fromKey, MONTHS, toKey, WEEKDAYS } from '@/logic/dates';
import { bestWeekday, byCategory, completedByDay, weeklyTrend, weekSummary } from '@/logic/insights';
import { consistency, isActive } from '@/logic/routines';
import { UpgradeCard, useUpgrade } from '@/components/plans/Upgrade';
import { useData } from '@/state/data';
import { useAccent, usePlan } from '@/state/session';
import { useNow } from '@/state/useNow';
import { colors, space, type } from '@/theme/tokens';

type Range = 'week' | 'month' | 'trend';

/** Single-series bars in the accent colour. Tap a bar to read its value. */
function Bars({ data, label }: { data: { key: string; axis: string; name: string; value: number }[]; label: string }) {
  const accent = useAccent();
  const [picked, setPicked] = useState<string | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const chosen = data.find((d) => d.key === picked);
  return (
    <View accessibilityLabel={label}>
      <Text style={text.caption}>{chosen ? `${chosen.name}: ${chosen.value} completed` : 'Tap a bar for details'}</Text>
      <View style={s.chart}>
        {data.map((d) => (
          <Pressable key={d.key} style={s.column} onPress={() => setPicked(d.key)} accessibilityRole="button" accessibilityLabel={`${d.name}: ${d.value} completed`}>
            {data.length <= 7 && <Text style={text.caption}>{d.value}</Text>}
            <View style={[s.bar, { height: d.value ? Math.max(4, (d.value / max) * 90) : 1, backgroundColor: d.value ? accent.solid : colors.borderStrong }, picked === d.key && { opacity: 0.6 }]} />
            <Text style={[text.caption, { fontSize: 10 }]} numberOfLines={1}>{d.axis}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function Insights() {
  const today = toKey(useNow());
  const [range, setRange] = useState<Range>('week');
  const { plus } = usePlan();
  const open = useUpgrade();
  const tasks = useData('tasks').items, routines = useData('routines').items, events = useData('events').items, notes = useData('notes').items;
  const summary = weekSummary(tasks, routines, events, today);
  const best = bestWeekday(tasks);
  const categories = byCategory(tasks);
  const active = routines.filter(isActive);

  const shown: Range = plus ? range : 'week';
  const bars = shown === 'trend'
    ? weeklyTrend(tasks, today).map((w) => ({ key: w.day, axis: formatLong(w.day).split(', ')[1], name: `Week from ${formatLong(w.day)}`, value: w.count }))
    : completedByDay(tasks, today, shown === 'week' ? 7 : 30).map((d, i) => ({
        key: d.day,
        axis: shown === 'week' ? WEEKDAYS[fromKey(d.day).getDay()] : i % 5 === 4 ? String(fromKey(d.day).getDate()) : ' ',
        name: formatLong(d.day),
        value: d.count,
      }));
  const total = bars.reduce((n, b) => n + b.value, 0);

  const stats: [string, string][] = [
    ['Tasks completed, 7 days', String(summary.done)],
    ['Tasks remaining', String(summary.open)],
    ['Events on your calendar, 7 days', String(summary.events)],
    ['Routines completed, 7 days', summary.routineScheduled ? `${summary.routineDone} of ${summary.routineScheduled}` : '—'],
    ['Notes saved', String(notes.length)],
    ['Most productive day', best ? `${WEEKDAYS[best.weekday]} (${best.count})` : 'Not enough data'],
  ];

  return (
    <Screen>
      <Header title="Insights" back />
      <View style={s.stats}>
        {stats.map(([label, value]) => (
          <View key={label} style={s.stat} accessibilityLabel={`${label}: ${value}`}>
            <Text style={[type.title, { color: colors.text }]}>{value}</Text>
            <Text style={text.caption}>{label}</Text>
          </View>
        ))}
      </View>
      <Text style={text.caption}>DAYFLOW can’t tell whether you attended an event, so it counts what was scheduled.</Text>

      <Section title="Completed tasks" />
      <Wrap>
        <Chip label="Daily" active={shown === 'week'} onPress={() => setRange('week')} />
        <Chip label={plus ? 'Monthly' : 'Monthly · Plus'} active={shown === 'month'} onPress={() => (plus ? setRange('month') : open('analytics'))} />
        <Chip label={plus ? 'Weekly trend' : 'Weekly trend · Plus'} active={shown === 'trend'} onPress={() => (plus ? setRange('trend') : open('analytics'))} />
      </Wrap>
      {total ? <Bars key={shown} data={bars} label={`Completed tasks chart, ${total} in total`} /> : <Empty icon="stats-chart-outline" title="No completed tasks in this period" />}
      {shown === 'month' && <Text style={text.caption}>Last 30 days, ending {MONTHS[fromKey(today).getMonth()]} {fromKey(today).getDate()}: {total} completed.</Text>}

      {!plus ? (
        <>
          <UpgradeCard feature="analytics" />
          <View style={{ gap: 6, opacity: 0.55 }} accessibilityLabel="Example of the category breakdown in Plus">
            <Text style={text.caption}>Example, not your data</Text>
            <Text style={text.label}>School · 8 done, 2 open</Text>
            <Progress ratio={0.8} label="Example bar" />
            <Text style={text.label}>Personal · 3 done, 3 open</Text>
            <Progress ratio={0.5} label="Example bar" />
          </View>
        </>
      ) : (
        <>
          <Section title="By category" />
          {!categories.length && <Empty icon="pricetag-outline" title="No tasks yet" />}
          {categories.map((c) => (
            <View key={c.name} style={{ gap: 6 }}>
              <Row title={c.name} subtitle={`${c.done} done · ${c.open} open`} />
              <Progress ratio={c.done / (c.done + c.open)} label={`${c.name}: share completed`} />
            </View>
          ))}

          <Section title="Routine consistency, 30 days" />
          {!active.length && <Empty icon="repeat-outline" title="No active routines" />}
          {active.map((r) => {
            const c = consistency(r, today, 30, toKey(new Date(r.createdAt)));
            return (
              <View key={r.id} style={{ gap: 6 }}>
                <Row title={r.title} subtitle={c.scheduled ? `${c.done} of ${c.scheduled} scheduled days` : 'Nothing scheduled yet'} />
                <Progress ratio={c.scheduled ? c.done / c.scheduled : 0} label={`${r.title} consistency`} />
              </View>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg },
  stat: { width: '50%', paddingRight: space.md },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, paddingTop: space.sm, borderBottomWidth: 0 },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4, minHeight: 120 },
  bar: { width: '80%', maxWidth: 28, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
