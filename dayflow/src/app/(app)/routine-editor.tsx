import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { TimeField } from '@/components/forms/pickers';
import { Button, Chip, Field, Header, IconButton, Screen, Wrap, text } from '@/components/ui';
import { WEEKDAYS } from '@/logic/dates';
import { requestPermission } from '@/services/notifications';
import { useUpgrade } from '@/components/plans/Upgrade';
import { useActions, useData } from '@/state/data';
import { usePlan } from '@/state/session';
import { space } from '@/theme/tokens';
import type { Routine, Step } from '@/types';

const TEMPLATES = ['Morning', 'Evening', 'School', 'Work', 'Fitness', 'Weekend'];
const PREMIUM: Record<string, { steps: string[]; duration: string }> = {
  'Deep work': { steps: ['Silence notifications', 'Write one clear goal', 'Focus for 45 minutes', 'Stretch and drink water', 'Note where to restart'], duration: '60' },
  'Exam prep': { steps: ['List what’s on the exam', 'Pick the weakest topic', 'Test yourself without notes', 'Check the answers', 'Plan the next session'], duration: '45' },
  'Weekly reset': { steps: ['Clear your inbox', 'Review unfinished tasks', 'Check next week’s calendar', 'Choose three priorities', 'Tidy your space'], duration: '30' },
};

export default function RoutineEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { items, ready } = useData('routines');
  const existing = items.find((r) => r.id === id);
  if (id && !existing) return <Screen><Header title={ready ? 'Routine not found' : 'Loading…'} back /></Screen>;
  return <Form key={existing?.id ?? 'new'} existing={existing} />;
}

function Form({ existing }: { existing?: Routine }) {
  const { save, newId } = useActions();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [steps, setSteps] = useState<Step[]>(existing?.steps ?? []);
  const [step, setStep] = useState('');
  const [days, setDays] = useState<number[]>(existing?.days ?? []);
  const [time, setTime] = useState<string | null>(existing?.time ?? null);
  const [duration, setDuration] = useState(existing?.duration ? String(existing.duration) : '');
  const [remind, setRemind] = useState(existing?.remind ?? false);
  const submitted = useRef(false);
  const { plus } = usePlan();
  const upgrade = useUpgrade();

  const made = () => ({ id: newId(), title: step.trim().slice(0, 100) });
  const addStep = () => {
    if (!step.trim()) return;
    setSteps([...steps, made()]);
    setStep('');
  };
  const up = (i: number) => {
    const next = [...steps];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    setSteps(next);
  };

  const submit = () => {
    if (submitted.current || !title.trim()) return;
    submitted.current = true;
    save('routines', {
      ...existing,
      id: existing?.id ?? newId(), title: title.trim(), doneOn: existing?.doneOn ?? [], createdAt: existing?.createdAt ?? Date.now(),
      steps: step.trim() ? [...steps, made()] : steps,
      days: [...days].sort(), time, duration: Math.min(1440, Number(duration.replace(/\D/g, ''))) || null,
      remind: remind && !!time, status: existing?.status ?? 'active', log: existing?.log ?? {},
    });
    if (router.canGoBack()) router.back();
    else router.replace('/routines');
  };

  return (
    <Screen>
      <Header title={existing ? 'Edit routine' : 'New routine'} back />
      <Field label="Routine name" value={title} onChangeText={setTitle} maxLength={100} />
      {!existing && <Wrap>{TEMPLATES.map((t) => <Chip key={t} label={t} active={title === `${t} routine`} onPress={() => setTitle(`${t} routine`)} />)}</Wrap>}
      {!existing && (
        <Wrap>
          {Object.entries(PREMIUM).map(([name, t]) => (
            <Chip
              key={name}
              label={plus ? name : `${name} · Plus`}
              active={title === `${name} routine`}
              onPress={() => {
                if (!plus) return upgrade('templates');
                setTitle(`${name} routine`);
                setSteps(t.steps.map((s) => ({ id: newId(), title: s })));
                setDuration(t.duration);
              }}
            />
          ))}
        </Wrap>
      )}
      <Text style={text.caption}>Steps, in order</Text>
      {steps.map((s, i) => (
        <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Text style={[text.body, { flex: 1 }]}>{i + 1}. {s.title}</Text>
          {i > 0 && <IconButton icon="arrow-up" label={`Move ${s.title} up`} onPress={() => up(i)} />}
          <IconButton icon="close" label={`Remove ${s.title}`} onPress={() => setSteps(steps.filter((x) => x.id !== s.id))} />
        </View>
      ))}
      {steps.length < 50 && <Field label="Add a step" value={step} onChangeText={setStep} onSubmitEditing={addStep} submitBehavior="submit" maxLength={100} right={<IconButton icon="add" label="Add step" onPress={addStep} />} />}
      <Text style={text.caption}>Days (none selected = every day)</Text>
      <Wrap>{WEEKDAYS.map((d, i) => <Chip key={d} label={d} active={days.includes(i)} onPress={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])} />)}</Wrap>
      <Wrap>
        <Chip label="Any time" active={!time} onPress={() => { setTime(null); setRemind(false); }} />
        <Chip label="Set a start time" active={!!time} onPress={() => setTime(time ?? '07:30')} />
      </Wrap>
      {time && (
        <>
          <TimeField label="Preferred start" value={time} onChange={setTime} />
          <Wrap>
            <Chip label="No reminder" active={!remind} onPress={() => setRemind(false)} />
            <Chip label="Remind me then" active={remind} onPress={() => { setRemind(true); void requestPermission(); }} />
          </Wrap>
        </>
      )}
      <Field label="Duration in minutes (optional)" value={duration} onChangeText={setDuration} keyboardType="number-pad" maxLength={4} />
      <Button title={existing ? 'Save routine' : 'Create routine'} onPress={submit} disabled={!title.trim()} />
    </Screen>
  );
}
