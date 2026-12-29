import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { addDays, dayName, dayOfWeek, shortDate } from '@/domain/dates';
import { isRestDay, MAX_REST_DATES_PER_WEEK, MAX_REST_WEEKDAYS, restWeekdaysOn, upcomingBreak } from '@/domain/streaks';
import { useStore } from '@/store';
import { useStats } from '@/store/hooks';
import { confirm, toast } from '@/store/ui';
import { space } from '@/theme';

const LENGTHS = [3, 5, 7, 14];
const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm } as const;

export default function FlexDays() {
  const { today, stats } = useStats();
  const rest = useStore((s) => s.rest);
  const [from, setFrom] = useState(0);
  const [days, setDays] = useState(3);
  const current = upcomingBreak(rest, today);
  const weekdays = restWeekdaysOn(rest, today);

  const toggleWeekday = (day: number) => {
    const next = weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day];
    if (next.length > MAX_REST_WEEKDAYS) return toast(`Up to ${MAX_REST_WEEKDAYS} rest days a week`);
    useStore.getState().setRestDays(next);
  };

  return (
    <Screen>
      <Header title="Flex Days" subtitle="Plan breaks without losing anything" back />
      <Glass style={{ gap: 4 }}>
        <Text variant="heading">Every small step counts.</Text>
        <Text variant="caption">
          Rest days and breaks never add to or break a streak. Your completed missions ({stats.total}), best streak ({stats.best}) and medals are always kept.
        </Text>
      </Glass>

      <Section title="Rest a single day">
        <View style={wrap}>
          {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((key) => (
            <Chip
              key={key}
              label={`${dayName(dayOfWeek(key)).slice(0, 3)} ${Number(key.slice(8))}`}
              selected={isRestDay(rest, key)}
              onPress={() => {
                if (!useStore.getState().toggleRestDate(key))
                  toast(isRestDay(rest, key) ? 'That day is part of your schedule or break' : `Up to ${MAX_REST_DATES_PER_WEEK} one-off rest days a week`);
              }}
            />
          ))}
        </View>
      </Section>

      <Section title="Weekly rest days">
        <View style={wrap}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <Chip key={d} label={dayName(d).slice(0, 3)} selected={weekdays.includes(d)} onPress={() => toggleWeekday(d)} />)}
        </View>
        <Text variant="caption">Changes apply from today. Past days stay as they were.</Text>
      </Section>

      <Section title="Take a break">
        {current ? (
          <Glass style={{ gap: space.md }}>
            <Text variant="heading">{current.from > today ? 'Break planned' : 'You’re on a break'}</Text>
            <Text>{shortDate(current.from)} – {shortDate(current.to)}. Ready when you are.</Text>
            <Button
              variant="secondary"
              label={current.from > today ? 'Cancel break' : 'End break now'}
              onPress={() => confirm({ title: 'End this break?', message: 'Days already rested stay rested.', confirm: 'End break', onConfirm: () => useStore.getState().endBreak() })}
            />
          </Glass>
        ) : (
          <Glass style={{ gap: space.md }}>
            <Text variant="label">Starting</Text>
            <View style={wrap}>
              {[[0, 'Today'], [1, 'Tomorrow'], [7, 'In a week']].map(([offset, label]) => (
                <Chip key={label} label={String(label)} selected={from === offset} onPress={() => setFrom(Number(offset))} />
              ))}
            </View>
            <Text variant="label">For</Text>
            <View style={wrap}>
              {LENGTHS.map((n) => <Chip key={n} label={`${n} days`} selected={days === n} onPress={() => setDays(n)} />)}
            </View>
            <Button label="Plan break" onPress={() => { if (useStore.getState().planBreak(addDays(today, from), days)) toast('Break planned. Enjoy it.'); }} />
          </Glass>
        )}
      </Section>
    </Screen>
  );
}
