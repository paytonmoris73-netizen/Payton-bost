import { router, useLocalSearchParams } from 'expo-router';
import { Archive, Bookmark, Pencil, Send, SearchX, Sun, Trash2 } from '@/components/icons';
import { ReminderPicker } from '@/components/ReminderPicker';
import { View } from 'react-native';
import { Button, IconButton } from '@/components/Button';
import { Meta } from '@/components/ChallengeCard';
import { EmptyState } from '@/components/Controls';
import { MissionPanel } from '@/components/MissionPanel';
import { ChallengeArt } from '@/components/ChallengeArt';
import { Glass } from '@/components/Glass';
import { goBack, Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { categoryById, TIER_LABEL } from '@/data/categories';
import { challengePoints } from '@/domain/rewards';
import { useStore } from '@/store';
import { useChallenge, useDailyDrop } from '@/store/hooks';
import { confirm, toast } from '@/store/ui';
import { space } from '@/theme';

export default function ChallengeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const challenge = useChallenge(id);
  const saved = useStore((s) => s.saved.includes(id));
  const times = useStore((s) => s.completions.filter((c) => c.challengeId === id).length);
  const { drop } = useDailyDrop();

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
        <ChallengeArt category={challenge.category} tier={challenge.tier} size={88} />
        <Text variant="overline">{TIER_LABEL[challenge.tier]} mission{challenge.archived ? ' · Archived' : ''}</Text>
        <Text variant="display">{challenge.title}</Text>
        <Text>{challenge.description}</Text>
        <Meta challenge={challenge} />
        <Text variant="caption">
          {challenge.custom ? `Your private challenge · ${challenge.frequency}. ` : ''}
          {times ? `You’ve completed this ${times} ${times === 1 ? 'time' : 'times'}.` : 'You haven’t tried this one yet.'}
        </Text>
      </View>
      <Glass strong>
        <MissionPanel key={challenge.id} challenge={challenge} />
      </Glass>
      <Section title="Reward">
        <Glass style={{ gap: 4 }}>
          <Text variant="heading">{challengePoints(challenge)} points</Text>
          <Text variant="caption">
            {challenge.custom
              ? 'Up to two of your own challenges earn points each day.'
              : 'Once per day. Trying a new category adds 15; a Circle mission adds 5.'}
          </Text>
        </Glass>
      </Section>
      {drop.selectedId === challenge.id ? (
        <ReminderPicker title={challenge.title} />
      ) : !challenge.archived ? (
        <Button variant="secondary" icon={Sun} label="Make this today’s mission" onPress={() => { useStore.getState().chooseDrop(challenge.id); toast('Set as today’s mission'); }} />
      ) : null}
      {challenge.custom ? (
        <>
        <Button variant="secondary" icon={Pencil} label="Edit challenge" onPress={() => router.push(`/create?id=${challenge.id}`)} />
        <Button
          variant="secondary"
          icon={Archive}
          label={challenge.archived ? 'Restore from archive' : 'Archive challenge'}
          onPress={() => useStore.getState().setArchived(challenge.id, !challenge.archived)}
        />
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
        </>
      ) : (
        <Button variant="secondary" icon={Send} label="Challenge Relay" onPress={() => router.push(`/share/${challenge.id}`)} />
      )}
    </Screen>
  );
}
