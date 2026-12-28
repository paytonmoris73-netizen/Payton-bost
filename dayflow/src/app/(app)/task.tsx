import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { DateField } from '@/components/forms/pickers';
import { Button, Chip, ChipRow, Field, Header, Screen, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { toKey } from '@/logic/dates';
import { useActions, useData } from '@/state/data';
import { space } from '@/theme/tokens';
import type { Priority, Task } from '@/types';

export default function TaskEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { items, ready } = useData('tasks');
  const existing = items.find((t) => t.id === id);
  // Wait for data before mounting the form, so it initialises from the real task.
  if (id && !existing) return <Screen><Header title={ready ? 'Task not found' : 'Loading…'} back /></Screen>;
  return <Form key={existing?.id ?? 'new'} existing={existing} />;
}

const close = () => (router.canGoBack() ? router.back() : router.replace('/tasks'));

function Form({ existing }: { existing?: Task }) {
  const { save, remove, newId } = useActions();
  const confirm = useConfirm();
  const { items } = useData('tasks');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 'medium');
  const [due, setDue] = useState<string | null>(existing ? existing.due : toKey(new Date()));
  const [category, setCategory] = useState(existing?.category ?? '');
  const submitted = useRef(false);
  const categories = [...new Set(['School', 'Work', 'Personal', ...items.map((t) => t.category).filter(Boolean)])];

  const submit = () => {
    if (submitted.current || !title.trim()) return;
    submitted.current = true;
    save('tasks', {
      id: existing?.id ?? newId(), title: title.trim(), priority, due, category: category.trim(),
      done: existing?.done ?? false, completedAt: existing?.completedAt ?? null, createdAt: existing?.createdAt ?? Date.now(),
    });
    close();
  };

  return (
    <Screen>
      <Header title={existing ? 'Edit task' : 'New task'} back />
      <Field label="What needs doing?" value={title} onChangeText={setTitle} autoFocus={!existing} maxLength={200} onSubmitEditing={submit} />
      <DateField label="Due date" value={due} onChange={setDue} clearable />
      <Text style={text.caption}>Priority</Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {(['low', 'medium', 'high'] as const).map((p) => <Chip key={p} label={p[0].toUpperCase() + p.slice(1)} active={priority === p} onPress={() => setPriority(p)} />)}
      </View>
      <Field label="Category (optional)" value={category} onChangeText={setCategory} maxLength={40} />
      <ChipRow>{categories.map((c) => <Chip key={c} label={c} active={category === c} onPress={() => setCategory(category === c ? '' : c)} />)}</ChipRow>
      <Button title={existing ? 'Save task' : 'Add task'} onPress={submit} disabled={!title.trim()} />
      {existing && (
        <Button title="Delete task" variant="danger" icon="trash-outline" onPress={() => confirm({ title: 'Delete this task?', choices: [{ label: 'Delete', danger: true, run: () => { remove('tasks', existing.id); close(); } }] })} />
      )}
    </Screen>
  );
}
