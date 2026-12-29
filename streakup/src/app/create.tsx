import { router, useLocalSearchParams } from 'expo-router';
import { Info } from '@/components/icons';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { ChallengeArt } from '@/components/ChallengeArt';
import { Meta } from '@/components/ChallengeCard';
import { CATEGORY_ICONS } from '@/components/categoryIcons';
import { Chip, Field, Notice, Segmented } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { goBack, Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { CATEGORIES } from '@/data/categories';
import { REMINDER_TIMES } from '@/domain/reminders';
import type { CategoryId, Difficulty, Frequency } from '@/domain/types';
import { validateChallenge, type ChallengeDraft, type FieldErrors } from '@/domain/validation';
import { notificationsSupported, requestPermission } from '@/services/notifications';
import { useStore, type CustomInput } from '@/store';
import { toast } from '@/store/ui';
import { space } from '@/theme';

const FREQUENCIES: { id: Frequency; label: string; detail: string }[] = [
  { id: 'once', label: 'Once', detail: 'Complete it a single time.' },
  { id: 'daily', label: 'Daily', detail: 'Once each day.' },
  { id: 'weekly', label: 'Weekly', detail: 'Once each week.' },
  { id: 'weekdays', label: 'Weekdays', detail: 'Monday to Friday.' },
  { id: 'flexible', label: 'Flexible', detail: 'Whenever you like, at most once a day.' },
];

/** Creates a challenge, or edits one when opened with ?id=. */
export default function Create() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.custom.find((c) => c.id === id));
  const [draft, setDraft] = useState<ChallengeDraft>({
    title: existing?.title ?? '',
    description: existing?.description ?? '',
    minutes: String(existing?.minutes ?? 10),
  });
  const [category, setCategory] = useState<CategoryId>(existing?.category ?? 'everyday');
  const [difficulty, setDifficulty] = useState<Difficulty>(existing?.difficulty ?? 'easy');
  const [frequency, setFrequency] = useState<Frequency>(existing?.frequency ?? 'daily');
  const [reminderTime, setReminder] = useState<string | null>(existing?.reminderTime ?? null);
  const [errors, setErrors] = useState<FieldErrors<ChallengeDraft>>({});
  const [preview, setPreview] = useState(false);
  const saving = useRef(false);

  const set = (key: keyof ChallengeDraft) => (value: string) => {
    setDraft({ ...draft, [key]: value });
    setErrors({ ...errors, [key]: undefined });
  };

  const input: CustomInput = {
    title: draft.title.trim(),
    description: draft.description.trim(),
    minutes: Number(draft.minutes),
    category,
    difficulty,
    frequency,
    reminderTime,
  };

  const chooseReminder = async (time: string | null) => {
    if (time && !(await requestPermission())) return toast('Notifications are blocked in your device settings');
    setReminder(time);
  };

  const review = () => {
    const found = validateChallenge(draft);
    setErrors(found);
    if (!Object.keys(found).length) setPreview(true);
  };

  const save = () => {
    if (saving.current) return;
    saving.current = true;
    if (existing) {
      useStore.getState().updateCustom(existing.id, input);
      toast('Challenge updated');
      goBack();
    } else {
      const created = useStore.getState().addCustom(input);
      toast('Saved to your challenges');
      router.replace(`/challenge/${created}`);
    }
  };

  if (preview) {
    const tier = input.minutes <= 5 ? 'quick' : input.minutes <= 15 ? 'standard' : 'stretch';
    return (
      <Screen>
        <Header title="Preview" />
        <Glass strong style={{ gap: space.md }}>
          <ChallengeArt category={category} tier={tier} size={72} />
          <Text variant="title">{input.title}</Text>
          <Text>{input.description}</Text>
          <Meta challenge={{ ...input, id: 'custom-preview', custom: true, tier, instructions: input.description }} />
          <Text variant="caption">
            {FREQUENCIES.find((f) => f.id === frequency)!.detail} {reminderTime ? `Reminder at ${reminderTime}. ` : ''}Private to you.
          </Text>
        </Glass>
        <Notice icon={Info}>Public publishing isn’t available yet. It needs content review.</Notice>
        <Button label={existing ? 'Save changes' : 'Save private challenge'} onPress={save} />
        <Button variant="secondary" label="Keep editing" onPress={() => setPreview(false)} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title={existing ? 'Edit challenge' : 'Create a challenge'} back />
      <Field label="Challenge name" value={draft.title} onChangeText={set('title')} maxLength={60} placeholder="Water the herbs" error={errors.title} />
      <Field label="Description" value={draft.description} onChangeText={set('description')} multiline maxLength={280} placeholder="What does doing it look like?" error={errors.description} hint={`${draft.description.length}/280`} />
      <View style={{ gap: space.sm }}>
        <Text variant="label" tone="dim">Category</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {CATEGORIES.map((c) => <Chip key={c.id} label={c.label} icon={CATEGORY_ICONS[c.id]} selected={category === c.id} onPress={() => setCategory(c.id)} />)}
        </View>
      </View>
      <View style={{ gap: space.sm }}>
        <Text variant="label" tone="dim">Difficulty</Text>
        <Segmented value={difficulty} onChange={setDifficulty} options={[{ id: 'easy', label: 'Easy' }, { id: 'moderate', label: 'Moderate' }, { id: 'challenging', label: 'Challenging' }]} />
      </View>
      <Field label="Estimated minutes" value={draft.minutes} onChangeText={set('minutes')} keyboardType="number-pad" maxLength={3} error={errors.minutes} />
      <View style={{ gap: space.sm }}>
        <Text variant="label" tone="dim">How often</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {FREQUENCIES.map((f) => <Chip key={f.id} label={f.label} selected={frequency === f.id} onPress={() => setFrequency(f.id)} />)}
        </View>
      </View>
      {notificationsSupported ? (
        <View style={{ gap: space.sm }}>
          <Text variant="label" tone="dim">Reminder (optional)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <Chip label="Off" selected={!reminderTime} onPress={() => setReminder(null)} />
            {REMINDER_TIMES.map((t) => <Chip key={t} label={t} selected={reminderTime === t} onPress={() => void chooseReminder(t)} />)}
          </View>
        </View>
      ) : null}
      <Button label="Preview" onPress={review} />
    </Screen>
  );
}
