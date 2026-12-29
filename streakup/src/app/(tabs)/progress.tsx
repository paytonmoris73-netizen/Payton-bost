import { router } from 'expo-router';
import { ChartNoAxesColumn, ChevronLeft, ChevronRight } from '@/components/icons';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { Badge } from '@/components/Badge';
import { Button, IconButton, Touch } from '@/components/Button';
import { EmptyState, ProgressBar } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { WeekDots } from '@/components/Momentum';
import { Header, Screen, Section, useWide } from '@/components/Screen';
import { Text } from '@/components/Text';
import { CATEGORIES } from '@/data/categories';
import { ACHIEVEMENTS } from '@/domain/achievements';
import { addDays, DAY_INITIALS, dayName, dayOfWeek, monthGrid, monthName, shortDate, toDateKey } from '@/domain/dates';
import { isRestDay, monthParticipation } from '@/domain/streaks';
import { completedWeeklyJoins, weeklyById } from '@/domain/weekly';
import { LevelBar } from '@/components/LevelBar';
import { useStore } from '@/store';
import { useStats } from '@/store/hooks';
import { color, space } from '@/theme';

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Glass style={styles.stat}>
      <Text variant="overline">{label}</Text>
      <Text variant="display">{value}</Text>
      <Text variant="caption">{note}</Text>
    </Glass>
  );
}

/** One series, one hue. Tapping a bar reads out its exact value. */
function WeekChart({ days }: { days: { key: string; count: number }[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const max = Math.max(1, ...days.map((d) => d.count));
  const selected = days.find((d) => d.key === picked);
  return (
    <Glass style={{ gap: space.md }}>
      <Text variant="caption" accessibilityLiveRegion="polite">
        {selected ? `${dayName(dayOfWeek(selected.key))}: ${selected.count} completed` : 'Missions completed per day. Tap a bar.'}
      </Text>
      <View style={styles.chart}>
        {days.map((d) => (
          <Touch key={d.key} onPress={() => setPicked(d.key)} style={styles.column} accessibilityLabel={`${dayName(dayOfWeek(d.key))}: ${d.count} completed`}>
            <View style={styles.plot}>
              {d.count ? <Text variant="caption">{d.count}</Text> : null}
              <Animated.View entering={FadeInDown.duration(350)} layout={LinearTransition} style={[styles.bar, { height: d.count ? Math.max(8, (d.count / max) * 96) : 2, backgroundColor: d.count ? (picked === d.key ? color.ice : color.violet) : color.line }]} />
            </View>
            <Text variant="caption" tone="dim">{DAY_INITIALS[dayOfWeek(d.key)]}</Text>
          </Touch>
        ))}
      </View>
    </Glass>
  );
}

function MonthCalendar({ today }: { today: string }) {
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const completions = useStore((s) => s.completions);
  const rest = useStore((s) => s.rest);
  const [y, m] = today.split('-').map(Number);
  const shown = new Date(y, m - 1 + offset, 1);
  const cells = monthGrid(shown.getFullYear(), shown.getMonth());
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    completions.forEach((c) => map.set(c.dateKey, (map.get(c.dateKey) ?? 0) + 1));
    return map;
  }, [completions]);
  const first = completions.length ? completions.map((c) => c.dateKey).sort()[0] : toDateKey();
  const monthStart = cells.find((c) => c)!;

  return (
    <Glass style={{ gap: space.md }}>
      <View style={styles.monthHead}>
        <IconButton icon={ChevronLeft} label="Previous month" onPress={() => { if (monthStart > first) setOffset(offset - 1); }} />
        <Text variant="heading">{monthName(shown.getMonth())} {shown.getFullYear()}</Text>
        <IconButton icon={ChevronRight} label="Next month" onPress={() => { if (offset < 0) setOffset(offset + 1); }} />
      </View>
      <View style={styles.grid}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <View key={i} style={styles.cell}><Text variant="caption" tone="faint">{d}</Text></View>
        ))}
        {cells.map((key, i) => {
          if (!key) return <View key={`blank-${i}`} style={styles.cell} />;
          const n = counts.get(key) ?? 0;
          const resting = !n && isRestDay(rest, key);
          return (
            <Touch key={key} style={styles.cell} onPress={() => setPicked(key)} accessibilityLabel={`${shortDate(key)}: ${n} completed${resting ? ', rest day' : ''}`}>
              <View style={[styles.day, n > 0 && { backgroundColor: `rgba(155,133,255,${Math.min(0.95, 0.35 + n * 0.2)})` }, resting && styles.restDay, key === today && styles.todayRing]}>
                <Text variant="caption" tone={key > today ? 'faint' : 'text'}>{Number(key.slice(8))}</Text>
              </View>
            </Touch>
          );
        })}
      </View>
      <Text variant="caption">
        {picked ? `${shortDate(picked)}: ${counts.get(picked) ?? 0} completed` : 'Deeper violet means more done. Dashed days are rest days.'}
      </Text>
    </Glass>
  );
}

export default function Progress() {
  const wide = useWide();
  const { today, stats, week } = useStats();
  const completions = useStore((s) => s.completions);
  const unlocked = useStore((s) => s.unlocked);
  const rest = useStore((s) => s.rest);
  const joinedWeekly = useStore((s) => s.joinedWeekly);

  const insights = useMemo(() => {
    const byCategory = CATEGORIES.map((c) => ({ ...c, count: completions.filter((x) => x.category === c.id).length }))
      .filter((c) => c.count)
      .sort((a, b) => b.count - a.count);
    const perDay = new Map<string, number>();
    completions.forEach((c) => perDay.set(c.dateKey, (perDay.get(c.dateKey) ?? 0) + 1));
    const busiest = [...perDay].sort((a, b) => b[1] - a[1])[0];
    return { byCategory, busiest, minutes: completions.reduce((n, c) => n + c.minutes, 0) };
  }, [completions]);

  const month = monthParticipation(completions, rest, today);
  const weeklies = completedWeeklyJoins(joinedWeekly, completions).slice(-8).reverse();
  const lastSeven = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(today, i - 6);
    return { key, count: completions.filter((c) => c.dateKey === key).length };
  });
  const history = ACHIEVEMENTS.filter((a) => unlocked[a.id]).sort((a, b) => unlocked[b.id]! - unlocked[a.id]!);

  if (!completions.length) {
    return (
      <Screen tabbed>
        <Header title="Progress" subtitle="Based on your completions" />
        <EmptyState icon={ChartNoAxesColumn} title="No activity yet" message="Complete a mission and your streak, calendar and records appear here." action={<Button label="See today’s drop" onPress={() => router.push('/today')} />} />
      </Screen>
    );
  }

  const left = (
    <View style={{ gap: space.xl }}>
      <View style={styles.stats}>
        <Stat label="Active streak" value={String(stats.current)} note="days running now" />
        <Stat label="Best streak" value={String(stats.best)} note="yours to keep" />
        <Stat label="Lifetime" value={String(stats.total)} note="challenges completed" />
        <Stat label="This week" value={`${Math.round(week.rate * 100)}%`} note={`${week.activeDays} of ${week.plannedDays} planned days`} />
        <Stat label="This month" value={`${Math.round(month.rate * 100)}%`} note={`${month.active} of ${month.planned} planned days`} />
        <Stat label="Successful days" value={String(stats.activeDays)} note="days with a mission done" />
      </View>
      <LevelBar />
      <Section title="Weekly momentum">
        <Glass><WeekDots week={week} /></Glass>
      </Section>
      <Section title="Last 7 days">
        <WeekChart days={lastSeven} />
      </Section>
    </View>
  );

  const right = (
    <View style={{ gap: space.xl }}>
      <Section title="Activity calendar"><MonthCalendar today={today} /></Section>
      <Section title="Where your time goes">
        <Glass style={{ gap: space.md }}>
          {insights.byCategory.map((c) => (
            <View key={c.id} style={{ gap: 6 }}>
              <View style={styles.between}>
                <Text variant="label">{c.label}</Text>
                <Text variant="caption">{c.count} · {Math.round((c.count / completions.length) * 100)}%</Text>
              </View>
              <ProgressBar value={c.count / insights.byCategory[0].count} />
            </View>
          ))}
        </Glass>
      </Section>
      <Section title="Personal records">
        <Glass style={{ gap: space.md }}>
          {[
            ['Longest streak', `${stats.best} ${stats.best === 1 ? 'day' : 'days'}`],
            ['Most in a day', insights.busiest ? `${insights.busiest[1]} on ${shortDate(insights.busiest[0])}` : '—'],
            ['Minutes of missions', String(insights.minutes)],
            ['Favourite category', insights.byCategory[0]?.label ?? '—'],
          ].map(([k, v]) => (
            <View key={k} style={styles.between}>
              <Text variant="body">{k}</Text>
              <Text variant="label">{v}</Text>
            </View>
          ))}
        </Glass>
      </Section>
      {weeklies.length ? (
        <Section title="Weekly missions">
          <Glass style={{ gap: space.md }}>
            {weeklies.map((j) => (
              <View key={`${j.weeklyId}-${j.weekKey}`} style={styles.between}>
                <Text variant="label">{weeklyById(j.weeklyId)!.title}</Text>
                <Text variant="caption">{shortDate(j.weekKey)} · completed</Text>
              </View>
            ))}
          </Glass>
        </Section>
      ) : null}
      <Section title="Achievement history" action={<Button small variant="ghost" label="View all" onPress={() => router.push('/achievements')} />}>
        <Glass style={{ gap: space.md }}>
          {history.map((a) => (
            <View key={a.id} style={styles.history}>
              <Badge def={a} earned size={44} />
              <View style={{ flex: 1 }}>
                <Text variant="label">{a.name}</Text>
                <Text variant="caption">{shortDate(toDateKey(new Date(unlocked[a.id]!)))}</Text>
              </View>
            </View>
          ))}
        </Glass>
      </Section>
    </View>
  );

  return (
    <Screen tabbed maxWidth={wide ? 1040 : 640}>
      <Header title="Progress" subtitle="Based on your completions" />
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.xl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>{left}</View>
          <View style={{ flex: 1 }}>{right}</View>
        </View>
      ) : (
        <>{left}{right}</>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  stat: { flexBasis: '45%', flexGrow: 1, gap: 2 },
  chart: { flexDirection: 'row', gap: 2 },
  column: { flex: 1, alignItems: 'center', gap: 6 },
  plot: { height: 116, justifyContent: 'flex-end', alignItems: 'center', gap: 3 },
  bar: { width: 18, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  monthHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
  day: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  restDay: { borderWidth: 1, borderStyle: 'dashed', borderColor: color.ice },
  todayRing: { borderWidth: 1.5, borderColor: color.text },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  history: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
