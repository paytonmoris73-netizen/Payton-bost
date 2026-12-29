import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Header, Icon, IconButton, Progress, Screen, Section, Touch, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { addDays, formatTime, fromKey, toKey, WEEKDAYS } from '@/logic/dates';
import { success, tick } from '@/services/haptics';
import { consistency, doneSteps, scheduledOn, stepsOf, toggleStep } from '@/logic/routines';
import { useActions, useData } from '@/state/data';
import { useAccent } from '@/state/session';
import { useNow } from '@/state/useNow';
import { radius, colors, space } from '@/theme/tokens';

export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = toKey(useNow());
  const accent = useAccent();
  const confirm = useConfirm();
  const { items, ready } = useData('routines');
  const { save, remove } = useActions();
  const [started, setStarted] = useState(false);
  const r = items.find((x) => x.id === id);
  if (!r) return <Screen><Header title={ready ? 'Routine not found' : 'Loading…'} back /></Screen>;

  const steps = stepsOf(r);
  const done = doneSteps(r, today);
  const next = steps.find((s) => !done.includes(s.id));
  const status = r.status ?? 'active';
  const week = consistency(r, today, 7, toKey(new Date(r.createdAt)));
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27));

  return (
    <Screen>
      <Header title={r.title} back right={<IconButton icon="create-outline" label="Edit routine" onPress={() => router.push({ pathname: '/routine-editor', params: { id: r.id } })} />} />
      <Text style={text.label}>
        {[status !== 'active' && status[0].toUpperCase() + status.slice(1), r.days?.length ? r.days.map((d) => WEEKDAYS[d]).join(', ') : 'Every day', r.time && formatTime(r.time), r.duration && `${r.duration} min`].filter(Boolean).join(' · ')}
      </Text>
      <Text style={text.heading}>{done.length} of {steps.length} steps done · {steps.length - done.length} remaining</Text>
      <Progress ratio={done.length / steps.length} label="Today’s progress" />
      {!started && !done.length && next && <Button title="Start routine" icon="play" onPress={() => setStarted(true)} />}
      {!next && <Text style={[text.body, { color: colors.success }]}>Done for today. Nice work.</Text>}
      {steps.map((s) => {
        const checked = done.includes(s.id);
        const current = (started || done.length > 0) && next?.id === s.id;
        return (
          <Touch
            key={s.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            accessibilityLabel={`${checked ? 'Uncheck' : 'Check'} ${s.title}`}
            onPress={() => {
              // A stronger buzz for the step that finishes the routine.
              if (!checked && done.length === stepsOf(r).length - 1) success();
              else tick();
              save('routines', toggleStep(r, today, s.id));
            }}
            style={[st.step, current && { borderColor: accent.solid }]}
          >
            <Icon name={checked ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={checked ? accent.solid : colors.textMuted} />
            <Text style={[text.heading, { flex: 1 }, checked && { color: colors.textMuted }]}>{s.title}</Text>
          </Touch>
        );
      })}

      <Section title={`Last 7 days: ${week.done} of ${week.scheduled}`} />
      <Text style={text.caption}>Past 4 weeks. Missed days are simply left empty.</Text>
      <View style={st.grid}>
        {days.map((d) => {
          const full = r.doneOn.includes(d);
          const part = !full && !!r.log?.[d]?.length;
          return (
            <View key={d} style={st.cell} accessibilityLabel={`${d}: ${full ? 'completed' : part ? 'partly done' : scheduledOn(r, d) ? 'not done' : 'not scheduled'}`}>
              <View style={[st.day, full && { backgroundColor: accent.solid }, part && { backgroundColor: accent.soft }]}>
                <Text style={[text.caption, full && { color: colors.text }]}>{fromKey(d).getDate()}</Text>
              </View>
            </View>
          );
        })}
      </View>

      {status !== 'archived' && <Button title={status === 'paused' ? 'Resume routine' : 'Pause routine'} variant="glass" onPress={() => save('routines', { ...r, status: status === 'paused' ? 'active' : 'paused' })} />}
      <Button title={status === 'archived' ? 'Restore from archive' : 'Archive routine'} variant="glass" onPress={() => save('routines', { ...r, status: status === 'archived' ? 'active' : 'archived' })} />
      <Button title="Delete routine" variant="danger" onPress={() => confirm({ title: `Delete “${r.title}”?`, message: 'Its history is deleted too.', choices: [{ label: 'Delete', danger: true, run: () => { remove('routines', r.id); router.back(); } }] })} />
    </Screen>
  );
}

const st = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  day: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glass },
});
