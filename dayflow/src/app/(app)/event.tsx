import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { DateField, TimeField } from '@/components/forms/pickers';
import { Button, Chip, Field, Header, Screen, Touch, Wrap, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { formatLong, toKey } from '@/logic/dates';
import { requestPermission } from '@/services/notifications';
import { useActions, useData } from '@/state/data';
import { colors, eventColors, space } from '@/theme/tokens';
import type { CalendarEvent, Repeat } from '@/types';

export default function EventEditor() {
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const { items, ready } = useData('events');
  const existing = items.find((e) => e.id === id);
  if (id && !existing) return <Screen><Header title={ready ? 'Event not found' : 'Loading…'} back /></Screen>;
  return <Form key={existing?.id ?? 'new'} existing={existing} occurrence={date} />;
}

const close = () => (router.canGoBack() ? router.back() : router.replace('/calendar'));
const nextHour = (t: string) => `${String(Math.min(23, Number(t.slice(0, 2)) + 1)).padStart(2, '0')}:${t.slice(3)}`;

function Form({ existing, occurrence }: { existing?: CalendarEvent; occurrence?: string }) {
  const { save, remove, newId } = useActions();
  const confirm = useConfirm();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [date, setDate] = useState(existing?.date ?? occurrence ?? toKey(new Date()));
  const [start, setStart] = useState(existing?.start ?? '09:00');
  const [end, setEnd] = useState(existing?.end ?? '10:00');
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? 'none');
  const [until, setUntil] = useState<string | null>(existing?.until ?? null);
  const [color, setColor] = useState(existing?.color ?? eventColors[0]);
  const [reminder, setReminder] = useState<number | null>(existing?.reminder ?? null);
  const submitted = useRef(false);

  const problem = end <= start ? 'End time must be after the start time.' : repeat !== 'none' && until && until < date ? '“Repeat until” is before the event date.' : null;

  const submit = () => {
    if (submitted.current || !title.trim() || problem) return;
    submitted.current = true;
    save('events', {
      id: existing?.id ?? newId(), title: title.trim(), description: description.trim(), date, start, end, repeat,
      until: repeat === 'none' ? null : until, skipped: existing?.skipped ?? [], color, reminder, createdAt: existing?.createdAt ?? Date.now(),
    });
    close();
  };

  const erase = () => {
    if (!existing) return;
    const all = { label: existing.repeat === 'none' ? 'Delete' : 'Delete all repeats', danger: true, run: () => { remove('events', existing.id); close(); } };
    const one = existing.repeat !== 'none' && occurrence
      ? [{ label: `Delete only ${formatLong(occurrence)}`, run: () => { save('events', { ...existing, skipped: [...existing.skipped, occurrence] }); close(); } }]
      : [];
    confirm({ title: 'Delete event?', choices: [...one, all] });
  };

  return (
    <Screen>
      <Header title={existing ? 'Edit event' : 'New event'} back />
      {existing && existing.repeat !== 'none' && <Text style={text.caption}>Changes apply to every repeat of this event.</Text>}
      <Field label="Event title" value={title} onChangeText={setTitle} autoFocus={!existing} maxLength={200} />
      <Field label="Description (optional)" value={description} onChangeText={setDescription} multiline maxLength={2000} />
      <DateField label="Date" value={date} onChange={(d) => d && setDate(d)} />
      <TimeField label="Starts" value={start} onChange={(v) => { setStart(v); if (end <= v) setEnd(nextHour(v)); }} />
      <TimeField label="Ends" value={end} onChange={setEnd} />
      <Text style={text.caption}>Repeat</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(['none', 'daily', 'weekly', 'monthly', 'yearly'] as const).map((r) => <Chip key={r} label={r[0].toUpperCase() + r.slice(1)} active={repeat === r} onPress={() => setRepeat(r)} />)}
      </View>
      {repeat !== 'none' && <DateField label="Repeat until" value={until} onChange={setUntil} clearable />}
      <Text style={text.caption}>Remind me</Text>
      <Wrap>
        {([[null, 'No reminder'], [0, 'At start'], [10, '10 min before'], [30, '30 min before'], [60, '1 hour before'], [1440, '1 day before']] as const).map(([m, label]) => (
          <Chip key={label} label={label} active={reminder === m} onPress={() => { setReminder(m); if (m !== null) void requestPermission(); }} />
        ))}
      </Wrap>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {eventColors.map((c, i) => (
          <Touch key={c} onPress={() => setColor(c)} accessibilityLabel={`Colour ${i + 1}`} accessibilityState={{ selected: color === c }} style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: color === c ? colors.text : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c }} />
          </Touch>
        ))}
      </View>
      {problem && <Text style={[text.label, { color: colors.danger }]}>{problem}</Text>}
      <Button title={existing ? 'Save event' : 'Add event'} onPress={submit} disabled={!title.trim() || !!problem} />
      {existing && <Button title="Delete event" variant="danger" icon="trash-outline" onPress={erase} />}
    </Screen>
  );
}
