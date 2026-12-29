import { router } from 'expo-router';
import { Info } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { CategoryTile, Meta } from '@/components/ChallengeCard';
import { CATEGORY_ICONS } from '@/components/categoryIcons';
import { Chip, Field, Notice, Segmented } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { CATEGORIES } from '@/data/categories';
import type { CategoryId, Challenge, Difficulty, Frequency } from '@/domain/types';
import { validateChallenge, type ChallengeDraft, type FieldErrors } from '@/domain/validation';
import { useStore } from '@/store';
import { toast } from '@/store/ui';
import { space } from '@/theme';

export default function Create() {
  const [draft, setDraft] = useState<ChallengeDraft>({ title: '', description: '', minutes: '10' });
  const [category, setCategory] = useState<CategoryId>('everyday');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [errors, setErrors] = useState<FieldErrors<ChallengeDraft>>({});
  const [preview, setPreview] = useState(false);
  const saving = useRef(false);

  const set = (key: keyof ChallengeDraft) => (value: string) => {
    setDraft({ ...draft, [key]: value });
    setErrors({ ...errors, [key]: undefined });
  };

  const input = {
    title: draft.title.trim(),
    description: draft.description.trim(),
    minutes: Number(draft.minutes),
    category,
    difficulty,
    frequency,
    visibility: 'private' as const,
  };

  const review = () => {
    const found = validateChallenge(draft);
    setErrors(found);
    if (!Object.keys(found).length) setPreview(true);
  };

  const save = () => {
    if (saving.current) return;
    saving.current = true;
    const id = useStore.getState().addCustom(input);
    toast('Saved to your challenges');
    router.replace(`/challenge/${id}`);
  };

  if (preview) {
    return (
      <Screen>
        <Header title="Preview" />
        <Glass strong style={{ gap: space.md }}>
          <CategoryTile category={category} size={56} />
          <Text variant="title">{input.title}</Text>
          <Text>{input.description}</Text>
          <Meta challenge={input as unknown as Challenge} />
          <Text variant="caption">Repeats: {frequency} · Private to you</Text>
        </Glass>
        <Notice icon={Info}>Public publishing isn’t available yet. It needs a configured backend and content review.</Notice>
        <Button label="Save private challenge" onPress={save} />
        <Button variant="secondary" label="Keep editing" onPress={() => setPreview(false)} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title="Create a challenge" back />
      <Field label="Challenge name" value={draft.title} onChangeText={set('title')} maxLength={60} placeholder="Water the herbs" error={errors.title} />
      <Field label="Description" value={draft.description} onChangeText={set('description')} multiline maxLength={280} placeholder="What does doing it look like?" error={errors.description} hint={`${draft.description.length}/280`} />
      <View style={{ gap: space.sm }}>
        <Text variant="label" tone="dim">Category</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {CATEGORIES.map((c) => <Chip key={c.id} label={c.label} tint={c.tint} icon={CATEGORY_ICONS[c.id]} selected={category === c.id} onPress={() => setCategory(c.id)} />)}
        </View>
      </View>
      <View style={{ gap: space.sm }}>
        <Text variant="label" tone="dim">Difficulty</Text>
        <Segmented value={difficulty} onChange={setDifficulty} options={[{ id: 'easy', label: 'Easy' }, { id: 'moderate', label: 'Moderate' }, { id: 'challenging', label: 'Challenging' }]} />
      </View>
      <Field label="Estimated minutes" value={draft.minutes} onChangeText={set('minutes')} keyboardType="number-pad" maxLength={3} error={errors.minutes} />
      <View style={{ gap: space.sm }}>
        <Text variant="label" tone="dim">How often</Text>
        <Segmented value={frequency} onChange={setFrequency} options={[{ id: 'once', label: 'Once' }, { id: 'daily', label: 'Daily' }, { id: 'weekdays', label: 'Weekdays' }, { id: 'weekly', label: 'Weekly' }]} />
      </View>
      <Button label="Preview" onPress={review} />
    </Screen>
  );
}
