import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateField, TimeField } from '@/components/forms/pickers';
import { Button, Chip, ChipRow, Field, Wrap, text } from '@/components/ui';
import { Frost } from '@/components/ui/Frost';
import { useToast } from '@/components/ui/Toast';
import { formatRelative, formatTime, toKey } from '@/logic/dates';
import { addItem, newList, roleOf } from '@/logic/lists';
import { parseWhen } from '@/logic/parse';
import { IDEAS_FOLDER } from '@/logic/search';
import { requestPermission } from '@/services/notifications';
import { useActions, useData } from '@/state/data';
import { usePrefs, useSession } from '@/state/session';
import { colors, eventColors, layout, radius, space } from '@/theme/tokens';

const KINDS = [['task', 'Task'], ['note', 'Note'], ['reminder', 'Reminder'], ['idea', 'Idea'], ['event', 'Event'], ['list', 'List item']] as const;
type Kind = (typeof KINDS)[number][0];

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
const later = (t: string) => `${String(Math.min(23, Number(t.slice(0, 2)) + 1)).padStart(2, '0')}:${t.slice(3)}`;

export default function Capture() {
  const inset = useSafeAreaInsets();
  const toast = useToast();
  const { user, profile } = useSession();
  const { prefs } = usePrefs();
  const { save, saveList, newId } = useActions();
  const { items: lists } = useData('lists');
  const [kind, setKind] = useState<Kind>('task');
  const [input, setInput] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState<string | null>(null);
  const [listId, setListId] = useState<string | null>(null);
  const [pickedDate, setDate] = useState<string | null | undefined>(undefined);
  const [pickedTime, setTime] = useState<string | null | undefined>(undefined);
  const submitted = useRef(false);

  const dated = kind === 'task' || kind === 'reminder' || kind === 'event';
  const found = useMemo(() => parseWhen(input), [input]);
  // What the user picks wins over what was read from the text.
  const date = pickedDate === undefined ? found.date : pickedDate;
  const time = pickedTime === undefined ? found.time : pickedTime;
  const used = dated && pickedDate === undefined && pickedTime === undefined && (found.date || found.time);
  const writable = lists.filter((l) => roleOf(l, user!.uid) !== 'viewer');
  const target = writable.find((l) => l.id === listId) ?? writable[0];

  const submit = () => {
    const raw = input.trim();
    if (!raw || submitted.current) return;
    submitted.current = true;
    const id = newId();
    const now = Date.now();
    const title = (used ? found.title : raw.split('\n')[0]).slice(0, 200);
    if (kind === 'task') {
      save('tasks', { id, title, priority: priority ?? prefs.priorities[Math.floor(prefs.priorities.length / 2)].id, due: date ?? null, category, done: false, completedAt: null, createdAt: now, remindAt: date ? (time ?? null) : null });
      if (date && time) void requestPermission();
    } else if (kind === 'note' || kind === 'idea') {
      const [first, ...rest] = raw.split('\n');
      save('notes', { id, title: first.slice(0, 200), body: rest.join('\n').trim(), folder: kind === 'idea' ? IDEAS_FOLDER : category, pinned: false, createdAt: now, updatedAt: now });
    } else if (kind === 'reminder') {
      // No time given: an hour from now today, or 9 AM on a later day.
      const today = toKey(new Date());
      const day = date ?? today;
      const fallback = day === today ? later(`${String(new Date().getHours()).padStart(2, '0')}:00`) : '09:00';
      save('reminders', { id, title, date: day, time: time ?? fallback, repeat: 'none', done: false, createdAt: now });
      void requestPermission();
    } else if (kind === 'event') {
      const start = time ?? '09:00';
      save('events', { id, title, description: '', date: date ?? toKey(new Date()), start, end: later(start), repeat: 'none', until: null, skipped: [], color: eventColors[0], createdAt: now, reminder: null });
    } else {
      const list = target ?? newList(newId(), 'My list', user!.uid, profile?.name || user!.email || 'Me');
      saveList(addItem(list, id, raw, user!.uid, now));
    }
    const where = kind === 'list' ? (target?.title ?? 'My list') : kind === 'idea' ? 'Ideas' : `${KINDS.find(([k]) => k === kind)![1]}s`;
    toast(`Saved to ${where}`);
    close();
  };

  return (
    <KeyboardAvoidingView style={s.scrim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close capture" />
      <View style={[s.sheet, { paddingBottom: inset.bottom + space.lg }]} accessibilityViewIsModal>
        <Frost />
        <ScrollView contentContainerStyle={{ gap: space.md }} keyboardShouldPersistTaps="handled">
          <ChipRow>{KINDS.map(([k, label]) => <Chip key={k} label={label} active={kind === k} onPress={() => setKind(k)} />)}</ChipRow>
          <Field label="Capture anything…" value={input} onChangeText={setInput} autoFocus maxLength={kind === 'note' || kind === 'idea' ? 5000 : 200} multiline={kind === 'note' || kind === 'idea'} onSubmitEditing={kind === 'note' || kind === 'idea' ? undefined : submit} />
          {used ? (
            <Wrap>
              <Text style={[text.caption, { alignSelf: 'center' }]}>Suggested: {[date && formatRelative(date, toKey(new Date())), time && formatTime(time)].filter(Boolean).join(', ')}</Text>
              <Chip label="Ignore" onPress={() => { setDate(null); setTime(null); }} />
            </Wrap>
          ) : null}
          {dated && <DateField label="Date" value={date ?? null} onChange={setDate} clearable />}
          {dated && (time ? <TimeField label="Time" value={time} onChange={setTime} /> : <Button title="Add a time" variant="text" onPress={() => setTime('09:00')} />)}
          {kind === 'task' && <ChipRow>{prefs.priorities.map((p) => <Chip key={p.id} label={p.name} active={priority === p.id} onPress={() => setPriority(priority === p.id ? null : p.id)} />)}</ChipRow>}
          {(kind === 'task' || kind === 'note') && <ChipRow>{prefs.categories.map((c) => <Chip key={c} label={c} active={category === c} onPress={() => setCategory(category === c ? '' : c)} />)}</ChipRow>}
          {kind === 'list' && (writable.length
            ? <ChipRow>{writable.map((l) => <Chip key={l.id} label={l.title} active={target?.id === l.id} onPress={() => setListId(l.id)} />)}</ChipRow>
            : <Text style={text.caption}>A list called “My list” will be created.</Text>)}
          <Button title="Save" onPress={submit} disabled={!input.trim()} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.scrim },
  sheet: { width: '100%', maxWidth: layout.maxWidth, maxHeight: '90%', overflow: 'hidden', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, borderWidth: 1, borderColor: colors.borderStrong, padding: space.lg },
});
