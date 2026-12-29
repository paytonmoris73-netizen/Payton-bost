import { router } from 'expo-router';
import { Check, Clock3 } from 'lucide-react-native';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { categoryById, DIFFICULTY_LABEL } from '@/data/categories';
import type { Challenge } from '@/domain/types';
import { useStore } from '@/store';
import { color, radius, space } from '@/theme';
import { Button, Touch } from './Button';
import { CATEGORY_ICONS } from './categoryIcons';
import { Glass } from './Glass';
import { Text } from './Text';

export function CategoryTile({ category, size = 44 }: { category: Challenge['category']; size?: number }) {
  const Icon = CATEGORY_ICONS[category];
  const { tint } = categoryById(category);
  return (
    <View style={{ width: size, height: size, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: `${tint}1F`, borderWidth: 1, borderColor: `${tint}33` }}>
      <Icon size={size * 0.46} color={tint} />
    </View>
  );
}

export function Meta({ challenge, minutes }: { challenge: Challenge; minutes?: number }) {
  return (
    <View style={styles.meta}>
      <Text variant="caption" style={{ color: categoryById(challenge.category).tint }}>{categoryById(challenge.category).label}</Text>
      <Text variant="caption" tone="faint">·</Text>
      <Clock3 size={12} color={color.faint} />
      <Text variant="caption">{minutes ?? challenge.minutes} min</Text>
      <Text variant="caption" tone="faint">·</Text>
      <Text variant="caption">{DIFFICULTY_LABEL[challenge.difficulty]}</Text>
    </View>
  );
}

export const ChallengeCard = memo(function ChallengeCard({ challenge, done }: { challenge: Challenge; done?: boolean }) {
  const active = useStore((s) => s.active.some((a) => a.challengeId === challenge.id));
  const open = () => router.push(`/challenge/${challenge.id}`);
  return (
    <Glass>
      <Touch onPress={open} accessibilityLabel={`${challenge.title}, details`} style={styles.top}>
        <CategoryTile category={challenge.category} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text variant="heading">{challenge.title}</Text>
          <Text variant="caption" numberOfLines={2}>{challenge.description}</Text>
        </View>
      </Touch>
      <View style={styles.bottom}>
        <Meta challenge={challenge} />
        <Button
          small
          variant="secondary"
          icon={done ? Check : undefined}
          label={done ? 'Done today' : active ? 'Continue' : 'Start'}
          onPress={() => {
            if (!done && !active) useStore.getState().begin(challenge.id, 'standard');
            open();
          }}
        />
      </View>
    </Glass>
  );
});

const styles = StyleSheet.create({
  top: { flexDirection: 'row', gap: space.md },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.md, gap: space.sm, flexWrap: 'wrap' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
});
