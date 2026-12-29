import { router } from 'expo-router';
import { Check, Clock3 } from '@/components/icons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { categoryById, DIFFICULTY_LABEL, TIER_LABEL } from '@/data/categories';
import { challengePoints } from '@/domain/rewards';
import type { Challenge } from '@/domain/types';
import { useStore } from '@/store';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';
import { Button, Touch } from './Button';
import { ChallengeArt } from './ChallengeArt';
import { Glass } from './Glass';
import { Text } from './Text';

export function Meta({ challenge }: { challenge: Challenge }) {
  return (
    <View style={styles.meta}>
      <Text variant="caption" tone="text">{categoryById(challenge.category).label}</Text>
      <Text variant="caption" tone="faint">·</Text>
      <Clock3 size={12} color={color.faint} />
      <Text variant="caption">{challenge.minutes} min</Text>
      <Text variant="caption" tone="faint">·</Text>
      <Text variant="caption">{DIFFICULTY_LABEL[challenge.difficulty]}</Text>
      <Text variant="caption" tone="faint">·</Text>
      <Text variant="caption">{challengePoints(challenge)} pts</Text>
    </View>
  );
}

export const ChallengeCard = memo(function ChallengeCard({ challenge, done, onDismiss }: { challenge: Challenge; done?: boolean; onDismiss?: () => void }) {
  const active = useStore((s) => s.active.find((a) => a.challengeId === challenge.id));
  const open = () => router.push(`/challenge/${challenge.id}`);
  const label = challenge.archived ? 'Archived' : done ? 'Done today' : active?.pausedOn ? 'Paused' : active ? 'Continue' : 'Start';
  return (
    <Glass>
      <Touch onPress={open} accessibilityLabel={`${challenge.title}, details`} style={styles.top}>
        <ChallengeArt category={challenge.category} tier={challenge.tier} size={48} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text variant="heading">{challenge.title}</Text>
          <Text variant="caption" numberOfLines={2}>{TIER_LABEL[challenge.tier]} · {challenge.description}</Text>
        </View>
      </Touch>
      <View style={styles.bottom}>
        <Meta challenge={challenge} />
        <View style={styles.actions}>
          {onDismiss ? <Button small variant="ghost" label="Not for me" onPress={onDismiss} /> : null}
          <Button
            small
            variant="secondary"
            icon={done ? Check : undefined}
            label={label}
            onPress={() => {
              if (!done && !active && !challenge.archived) {
                const result = useStore.getState().begin(challenge.id);
                if (!result.ok) toast(result.reason);
              }
              open();
            }}
          />
        </View>
      </View>
    </Glass>
  );
});

const styles = StyleSheet.create({
  top: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.md, gap: space.sm, flexWrap: 'wrap' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginLeft: 'auto' },
});
