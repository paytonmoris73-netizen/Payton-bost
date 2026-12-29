import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Day, MonthView } from '@/components/forms/MonthView';
import { EventRow } from '@/components/rows';
import { Card, Chip, Empty, Header, IconButton, Loading, Screen, Section, text } from '@/components/ui';
import { addDays, formatLong, monthGrid, toKey, weekOf, WEEKDAYS } from '@/logic/dates';
import { eventsOn } from '@/logic/recurrence';
import { useData } from '@/state/data';
import { useNow } from '@/state/useNow';
import { space } from '@/theme/tokens';
import type { DateKey } from '@/types';

type Mode = 'month' | 'week' | 'day';

export default function Calendar() {
  const today = toKey(useNow());
  const { items: events, ready } = useData('events');
  const [mode, setMode] = useState<Mode>('month');
  const [selected, setSelected] = useState<DateKey>(today);
  const [month, setMonth] = useState<DateKey>(today);

  const select = useCallback((d: DateKey) => { setSelected(d); setMonth(d); }, []);
  const changeMonth = useCallback((d: DateKey) => { setMonth(d); setSelected((s) => (s.slice(0, 7) === d.slice(0, 7) ? s : d.slice(0, 8) + '01')); }, []);
  const step = (n: number) => select(addDays(selected, n));

  const marks = useMemo(() => {
    const out = new Map<DateKey, string>();
    for (const day of [...monthGrid(month), ...weekOf(selected)]) {
      const first = eventsOn(events, day)[0];
      if (first) out.set(day, first.color);
    }
    return out;
  }, [events, month, selected]);

  const day = useMemo(() => eventsOn(events, selected), [events, selected]);
  const open = (id: string, date: string) => router.push({ pathname: '/event', params: { id, date } });

  return (
    <Screen style={{ paddingBottom: 96 }}>
      <Header title="Calendar" icon="calendar" right={<IconButton icon="add" label="Add event" onPress={() => router.push({ pathname: '/event', params: { date: selected } })} />} />
      <View style={s.modes}>
        {(['month', 'week', 'day'] as const).map((m) => <Chip key={m} label={m[0].toUpperCase() + m.slice(1)} active={mode === m} onPress={() => setMode(m)} />)}
        <View style={{ flex: 1 }} />
        {selected !== today && <Chip label="Today" onPress={() => select(today)} />}
      </View>

      {mode === 'month' && <Card><MonthView month={month} selected={selected} onSelect={select} onMonth={changeMonth} marks={marks} /></Card>}

      {mode !== 'month' && (
        <View style={s.stepper}>
          <IconButton icon="chevron-back" label={`Previous ${mode}`} onPress={() => step(mode === 'week' ? -7 : -1)} />
          <Text style={text.heading}>{mode === 'week' ? `${formatLong(weekOf(selected)[0])} – ${formatLong(weekOf(selected)[6])}` : formatLong(selected)}</Text>
          <IconButton icon="chevron-forward" label={`Next ${mode}`} onPress={() => step(mode === 'week' ? 7 : 1)} />
        </View>
      )}

      {mode === 'week' && (
        <View style={s.week}>
          {weekOf(selected).map((d, i) => (
            <View key={d} style={s.weekDay}>
              <Text style={[text.caption, { textAlign: 'center' }]}>{WEEKDAYS[i]}</Text>
              <Day fill day={d} selected={d === selected} today={d === today} mark={marks.get(d)} onSelect={select} />
            </View>
          ))}
        </View>
      )}

      <Section title={selected === today ? 'Today’s schedule' : formatLong(selected)} />
      {!ready ? <Loading /> : day.length ? (
        day.map((e) => <EventRow key={e.id} event={e} onPress={() => open(e.id, selected)} />)
      ) : (
        <Empty icon="calendar-clear-outline" title="Nothing scheduled" hint="Tap + to add an event on this day." />
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  modes: { flexDirection: 'row', gap: space.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  weekDay: { flex: 1 },
});
