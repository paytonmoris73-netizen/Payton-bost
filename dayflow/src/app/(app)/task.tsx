import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { DateField, TimeField } from '@/components/forms/pickers';
import { Button, Chip, ChipRow, Field, Header, Icon, IconButton, Screen, Touch, Wrap, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { toKey } from '@/logic/dates';
import { requestPermission } from '@/services/notifications';
import { useActions, useData } from '@/state/data';
import { usePrefs } from '@/state/session';
import { useToggleTask } from '@/state/useToggleTask';
import { colors, space } from '@/theme/tokens';
import type { Repeat, Step, Task } from '@/types';

export default function TaskEditor() {
  const { id, projectId } = useLocalSearchParams<{ id?: string; projectId?: string }>();
  const { items, ready } = useData('tasks');
  const existing = items.find((t) => t.id === id);
  // Wait for data before mounting the form, so it initialises from the real task.
  if (id && !existing) return <Screen><Header title={ready ? 'Task not found' : 'Loading…'} back /></Screen>;
  return <Form key={existing?.id ?? 'new'} existing={existing} projectId={projectId} />;
}

const close = () => (router.canGoBack() ? router.back() : router.replace('/tasks'));

function Form({ existing, projectId }: { existing?: Task; projectId?: string }) {
  const { save, remove, newId } = useActions();
  const confirm = useConfirm();
  const toggle = useToggleTask();
  const { prefs } = usePrefs();
  const { items } = useData('tasks');
  const { items: projects } = useData('projects');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [priority, setPriority] = useState(existing?.priority ?? prefs.priorities[Math.floor(prefs.priorities.length / 2)].id);
  const [due, setDue] = useState<string | null>(existing ? existing.due : toKey(new Date()));
  const [category, setCategory] = useState(existing?.category ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [project, setProject] = useState<string | null>(existing?.projectId ?? projectId ?? null);
  const [subtasks, setSubtasks] = useState<Step[]>(existing?.subtasks ?? []);
  const [step, setStep] = useState('');
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? 'none');
  const [remindAt, setRemindAt] = useState<string | null>(existing?.remindAt ?? null);
  const submitted = useRef(false);
  const categories = [...new Set([...prefs.categories, ...items.map((t) => t.category).filter(Boolean)])];

  const addStep = () => {
    if (!step.trim()) return;
    setSubtasks([...subtasks, { id: newId(), title: step.trim().slice(0, 200), done: false }]);
    setStep('');
  };

  const submit = () => {
    if (submitted.current || !title.trim()) return;
    submitted.current = true;
    // A step typed but not yet added still counts.
    const steps = step.trim() ? [...subtasks, { id: newId(), title: step.trim().slice(0, 200), done: false }] : subtasks;
    save('tasks', {
      ...existing,
      id: existing?.id ?? newId(), title: title.trim(), priority, due, category: category.trim(),
      description: description.trim(), notes, projectId: project, subtasks: steps,
      // Repeats and reminders count from a date.
      repeat: due ? repeat : 'none', remindAt: due ? remindAt : null,
      done: existing?.done ?? false, completedAt: existing?.completedAt ?? null, createdAt: existing?.createdAt ?? Date.now(),
    });
    close();
  };

  return (
    <Screen>
      <Header title={existing ? 'Edit task' : 'New task'} back />
      <Field label="What needs doing?" value={title} onChangeText={setTitle} autoFocus={!existing} maxLength={200} onSubmitEditing={submit} />
      <Field label="Description (optional)" value={description} onChangeText={setDescription} multiline maxLength={2000} />

      <Text style={text.caption}>Subtasks</Text>
      {subtasks.map((s) => (
        <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Touch accessibilityRole="checkbox" accessibilityState={{ checked: !!s.done }} accessibilityLabel={`${s.done ? 'Uncheck' : 'Check'} ${s.title}`} onPress={() => setSubtasks(subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}>
            <Icon name={s.done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={s.done ? colors.success : colors.textMuted} />
          </Touch>
          <Text style={[text.body, { flex: 1 }, s.done && { textDecorationLine: 'line-through', color: colors.textMuted }]}>{s.title}</Text>
          <IconButton icon="close" label={`Remove ${s.title}`} onPress={() => setSubtasks(subtasks.filter((x) => x.id !== s.id))} />
        </View>
      ))}
      <Field label="Add a subtask" value={step} onChangeText={setStep} onSubmitEditing={addStep} submitBehavior="submit" maxLength={200} right={<IconButton icon="add" label="Add subtask" onPress={addStep} />} />

      <DateField label="Due date" value={due} onChange={setDue} clearable />
      {due && (
        <>
          <Wrap>
            <Chip label="No reminder" active={!remindAt} onPress={() => setRemindAt(null)} />
            <Chip label="Remind me on the day" active={!!remindAt} onPress={() => { setRemindAt(remindAt ?? '09:00'); void requestPermission(); }} />
          </Wrap>
          {remindAt && <TimeField label="Reminder time" value={remindAt} onChange={setRemindAt} />}
          <Text style={text.caption}>Repeat</Text>
          <Wrap>{(['none', 'daily', 'weekly', 'monthly', 'yearly'] as const).map((r) => <Chip key={r} label={r[0].toUpperCase() + r.slice(1)} active={repeat === r} onPress={() => setRepeat(r)} />)}</Wrap>
        </>
      )}

      <Text style={text.caption}>Priority</Text>
      <Wrap>{prefs.priorities.map((p) => <Chip key={p.id} label={p.name} active={priority === p.id} onPress={() => setPriority(p.id)} />)}</Wrap>
      <Field label="Category (optional)" value={category} onChangeText={setCategory} maxLength={40} />
      <ChipRow>{categories.map((c) => <Chip key={c} label={c} active={category === c} onPress={() => setCategory(category === c ? '' : c)} />)}</ChipRow>
      {projects.length > 0 && (
        <>
          <Text style={text.caption}>Project</Text>
          <Wrap>
            <Chip label="No project" active={!project} onPress={() => setProject(null)} />
            {projects.map((p) => <Chip key={p.id} label={p.title} active={project === p.id} onPress={() => setProject(p.id)} />)}
          </Wrap>
        </>
      )}
      <Field label="Task notes" value={notes} onChangeText={setNotes} multiline maxLength={10000} />
      <Button title={existing ? 'Save task' : 'Add task'} onPress={submit} disabled={!title.trim()} />
      {existing && <Button title={existing.done ? 'Reopen task' : 'Mark complete'} variant="glass" onPress={() => { toggle(existing); close(); }} />}
      {existing && (
        <Button title="Delete task" variant="danger" icon="trash-outline" onPress={() => confirm({ title: 'Delete this task?', choices: [{ label: 'Delete', danger: true, run: () => { remove('tasks', existing.id); close(); } }] })} />
      )}
    </Screen>
  );
}
