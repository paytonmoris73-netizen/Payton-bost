import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addMonths, fromKey, monthGrid, MONTHS, toKey, WEEKDAYS } from '@/logic/dates';
import { useAccent } from '@/state/session';
import { colors, space, type } from '@/theme/tokens';
import type { DateKey } from '@/types';
import { IconButton } from '../ui';

interface Props {
  month: DateKey;
  selected: DateKey;
  onSelect: (d: DateKey) => void;
  onMonth: (d: DateKey) => void;
  /** Dot colour for days that have something on them. */
  marks?: Map<DateKey, string>;
}

export const MonthView = memo(function MonthView({ month, selected, onSelect, onMonth, marks }: Props) {
  const today = toKey(new Date());
  const d = fromKey(month);
  return (
    <View>
      <View style={s.head}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => onMonth(addMonths(month, -1))} />
        <Text style={s.title}>{MONTHS[d.getMonth()]} {d.getFullYear()}</Text>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => onMonth(addMonths(month, 1))} />
      </View>
      <View style={s.grid}>
        {WEEKDAYS.map((w) => <Text key={w} style={s.weekday}>{w}</Text>)}
        {monthGrid(month).map((key) => (
          <Day key={key} day={key} selected={key === selected} today={key === today} dim={key.slice(0, 7) !== month.slice(0, 7)} mark={marks?.get(key)} onSelect={onSelect} />
        ))}
      </View>
    </View>
  );
});

export const Day = memo(function Day({ day, selected, today, dim, mark, fill, onSelect }: { fill?: boolean; day: DateKey; selected: boolean; today: boolean; dim?: boolean; mark?: string; onSelect: (d: DateKey) => void }) {
  const accent = useAccent();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={day} accessibilityState={{ selected }} onPress={() => onSelect(day)} style={[s.cell, fill && { width: '100%' }]}>
      <View style={[s.circle, today && { borderColor: accent.solid }, selected && { backgroundColor: accent.solid, borderColor: accent.solid }]}>
        <Text style={[type.label, { color: dim && !selected ? colors.textMuted : colors.text, opacity: dim && !selected ? 0.55 : 1 }]}>{Number(day.slice(8))}</Text>
      </View>
      <View style={[s.dot, mark ? { backgroundColor: mark } : null]} />
    </Pressable>
  );
});

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.heading, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { ...type.caption, color: colors.textMuted, width: `${100 / 7}%`, textAlign: 'center', paddingVertical: space.sm },
  cell: { width: `${100 / 7}%`, alignItems: 'center', minHeight: 44 },
  circle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
});
