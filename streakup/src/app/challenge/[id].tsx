import { router, useLocalSearchParams } from 'expo-router';
import { Bookmark, Send, SearchX, Sun, Trash2 } from 'lucide-react-native';
import { View } from 'react-native';
import { Button, IconButton } from '@/components/Button';
import { CategoryTile, Meta } from '@/components/ChallengeCard';
import { EmptyState } from '@/components/Controls';
import { MissionControls } from '@/components/DailyDropCard';
import { Glass } from '@/components/Glass';
import { goBack, Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { categoryById, LEVELS } from '@/data/categories';
import { useStore } from '@/store';
import { useChallenge, useDailyDrop } from '@/store/hooks';
import { confirm, toast } from '@/store/ui';
import { space } from '@/theme';

export default function ChallengeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const challenge = useChallenge(id);
  const saved = useStore((s) => s.saved.includes(id));
  const times = useStore((s) => s.completions.filter((c) => c.challengeId === id).length);
  const drop = useDailyDrop();

  if (!challenge) {
    return (
      <Screen>
        <Header title="Challenge" back />
        <EmptyState icon={SearchX} title="Challenge not found" message="It may have been removed." action={<Button label="Explore" onPress={() => router.replace('/explore')} />} />
      </Screen>
    );
  }
  const category = categoryById(challenge.category);

  return (
    <Screen>
      <Header
        title={category.label}
        back
        right={
          <IconButton
            icon={Bookmark}
            label={saved ? 'Remove from saved' : 'Save for later'}
            active={saved}
            onPress={() => {
              useStore.getState().toggleSaved(challenge.id);
              toast(saved ? 'Removed from saved' : 'Saved for later');
            }}
          />
        }
      />
      <View style={{ gap: space.md }}>
        <CategoryTile category={challenge.category} size={64} />
        <Text variant="display">{challenge.title}</Text>
        <Text>{challenge.description}</Text>
        <Meta challenge={challenge} />
        <Text variant="caption">
          {challenge.custom ? `Your private challenge · ${challenge.frequency}. ` : ''}
          {times ? `You’ve completed this ${times} ${times === 1 ? 'time' : 'times'}.` : 'You haven’t tried this one yet.'}
        </Text>
      </View>
      <Glass strong tint={category.tint}>
        <MissionControls key={challenge.id} challenge={challenge} />
      </Glass>
      <Section title="Three ways to do it">
        <Glass style={{ gap: space.md }}>
          {LEVELS.map((l) => (
            <View key={l.id} style={{ gap: 2 }}>
              <Text variant="label" tone="violet">{l.label} · {challenge.levels[l.id].minutes} min</Text>
              <Text>{challenge.levels[l.id].mission}</Text>
            </View>
          ))}
        </Glass>
      </Section>
      {drop.id !== challenge.id ? (
        <Button variant="secondary" icon={Sun} label="Make this today’s drop" onPress={() => { useStore.getState().setDrop(challenge.id); toast('Set as today’s Daily Drop'); }} />
      ) : null}
      {challenge.custom ? (
        <Button
          variant="danger"
          icon={Trash2}
          label="Delete challenge"
          onPress={() =>
            confirm({
              title: 'Delete this challenge?',
              message: 'Past completions stay in your history.',
              confirm: 'Delete',
              destructive: true,
              onConfirm: () => {
                goBack();
                useStore.getState().removeCustom(challenge.id);
              },
            })
          }
        />
      ) : (
        <Button variant="secondary" icon={Send} label="Challenge Relay" onPress={() => router.push(`/share/${challenge.id}`)} />
      )}
    </Screen>
  );
}
