import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { DateField, TimeField } from '@/components/forms/pickers';
import { Button, Chip, Field, Header, Screen, Wrap, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { toKey } from '@/logic/dates';
import { atLocal } from '@/logic/reminders';
import { requestPermission } from '@/services/notifications';
import { useActions, useData } from '@/state/data';
import { colors } from '@/theme/tokens';
import type { Reminder, Repeat } from '@/types';

export default function ReminderEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { items, ready } = useData('reminders');
  const existing = items.find((r) => r.id === id);
  if (id && !existing) return <Screen><Header title={ready ? 'Reminder not found' : 'Loading…'} back /></Screen>;
  return <Form key={existing?.id ?? 'new'} existing={existing} />;
}

const close = () => (router.canGoBack() ? router.back() : router.replace('/reminders'));

/** The next quarter hour. */
function soon() {
  const d = new Date(Math.ceil((Date.now() + 60_000) / 900_000) * 900_000);
  return { date: toKey(d), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
}

function Form({ existing }: { existing?: Reminder }) {
  const { save, remove, newId } = useActions();
  const confirm = useConfirm();
  const [initial] = useState(soon);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [date, setDate] = useState(existing?.date ?? initial.date);
  const [time, setTime] = useState(existing?.time ?? initial.time);
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? 'none');
  const submitted = useRef(false);
  const past = repeat === 'none' && atLocal(date, time) < Date.now();

  const submit = () => {
    if (submitted.current || !title.trim()) return;
    submitted.current = true;
    void requestPermission();
    save('reminders', { id: existing?.id ?? newId(), title: title.trim(), date, time, repeat, done: false, createdAt: existing?.createdAt ?? Date.now() });
    close();
  };

  return (
    <Screen>
      <Header title={existing ? 'Edit reminder' : 'New reminder'} back />
      <Field label="Remind me to…" value={title} onChangeText={setTitle} autoFocus={!existing} maxLength={200} />
      <DateField label="Date" value={date} onChange={(d) => d && setDate(d)} />
      <TimeField label="Time" value={time} onChange={setTime} />
      <Wrap>{(['none', 'daily', 'weekly', 'monthly', 'yearly'] as const).map((r) => <Chip key={r} label={r === 'none' ? 'Once' : r[0].toUpperCase() + r.slice(1)} active={repeat === r} onPress={() => setRepeat(r)} />)}</Wrap>
      {past && <Text style={[text.label, { color: colors.warning }]}>That time has passed, so no alert will sound.</Text>}
      <Button title={existing ? 'Save reminder' : 'Add reminder'} onPress={submit} disabled={!title.trim()} />
      {existing && !existing.done && <Button title="Mark done" variant="glass" onPress={() => { save('reminders', { ...existing, done: true }); close(); }} />}
      {existing && <Button title="Delete reminder" variant="danger" onPress={() => confirm({ title: 'Delete this reminder?', choices: [{ label: 'Delete', danger: true, run: () => { remove('reminders', existing.id); close(); } }] })} />}
    </Screen>
  );
}
