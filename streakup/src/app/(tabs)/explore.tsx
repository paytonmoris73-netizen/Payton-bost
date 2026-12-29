import { router } from 'expo-router';
import { SearchX, Ticket } from '@/components/icons';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '@/components/Background';
import { Button, Touch } from '@/components/Button';
import { ChallengeCard } from '@/components/ChallengeCard';
import { ChallengeArt } from '@/components/ChallengeArt';
import { CATEGORY_ICONS } from '@/components/categoryIcons';
import { Chip, EmptyState, Field } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { CATEGORIES } from '@/data/categories';
import { LIBRARY } from '@/data/challenges';
import { recommend } from '@/domain/engine';
import { dayNumber } from '@/domain/dates';
import type { CategoryId, Challenge } from '@/domain/types';
import { WEEKLY } from '@/domain/weekly';
import { WeeklyCard } from '@/components/WeeklyCard';
import { tasteOf, useStore } from '@/store';
import { useToday } from '@/store/hooks';
import { space, TAB_BAR_SPACE } from '@/theme';

function Strip({ items }: { items: Challenge[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md }}>
      {items.map((c) => (
        <Touch key={c.id} onPress={() => router.push(`/challenge/${c.id}`)} accessibilityLabel={c.title}>
          <Glass style={styles.tile}>
            <ChallengeArt category={c.category} tier={c.tier} size={44} />
            <Text variant="heading" numberOfLines={2}>{c.title}</Text>
            <Text variant="caption">{c.minutes} min</Text>
          </Glass>
        </Touch>
      ))}
    </ScrollView>
  );
}

function WeeklyList() {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md }}>
      {WEEKLY.map((w) => <WeeklyCard key={w.id} weekly={w} style={styles.weekly} />)}
    </ScrollView>
  );
}

export default function Explore() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | null>(null);
  const deferred = useDeferredValue(query.trim().toLowerCase());
  const custom = useStore((s) => s.custom);
  const saved = useStore((s) => s.saved);
  const completions = useStore((s) => s.completions);
  const profile = useStore((s) => s.profile);
  const feedback = useStore((s) => s.feedback);
  const dismissed = useStore((s) => s.dismissed);

  const all = useMemo(() => [...custom.filter((c) => !c.archived), ...LIBRARY], [custom]);
  const filtering = !!deferred || !!category;
  const results = useMemo(
    () => all.filter((c) => (!category || c.category === category) && (!deferred || `${c.title} ${c.description}`.toLowerCase().includes(deferred))),
    [all, category, deferred],
  );
  const picks = useMemo(
    () => recommend(LIBRARY, tasteOf({ profile, completions, feedback, dismissed }, today), 4),
    [profile, completions, feedback, dismissed, today],
  );
  const fresh = useMemo(() => [0, 1, 2, 3].map((i) => LIBRARY[(dayNumber(today) * 3 + i * 9) % LIBRARY.length]), [today]);
  const doneToday = useMemo(() => new Set(completions.filter((c) => c.dateKey === today).map((c) => c.challengeId)), [completions, today]);
  const savedList = all.filter((c) => saved.includes(c.id));

  return (
    <View style={{ flex: 1 }}>
      <Background />
      <FlatList
        data={results}
        keyExtractor={(c) => c.id}
        extraData={doneToday}
        initialNumToRender={6}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + TAB_BAR_SPACE }]}
        renderItem={({ item }) => <ChallengeCard challenge={item} done={doneToday.has(item.id)} />}
        ListHeaderComponent={
          <View style={{ gap: space.xl, marginBottom: space.xs }}>
            <Header title="Explore" subtitle="Find your next small win" right={<Button small variant="secondary" label="Create" onPress={() => router.push('/create')} />} />
            <Field label="Search challenges" placeholder="Try “walk” or “photo”" value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
            <View style={styles.chips}>
              {CATEGORIES.map((c) => (
                <Chip key={c.id} label={c.label} icon={CATEGORY_ICONS[c.id]} selected={category === c.id} onPress={() => setCategory(category === c.id ? null : c.id)} />
              ))}
            </View>
            {filtering ? (
              <Text variant="caption">{results.length} {results.length === 1 ? 'challenge' : 'challenges'}</Text>
            ) : (
              <>
                <Section title="Weekly challenges"><WeeklyList /></Section>
                <Section title="Featured this week"><Strip items={LIBRARY.filter((c) => c.featured).slice(0, 10)} /></Section>
                <Section title="Recommended for you" action={dismissed.length ? <Button small variant="ghost" label="Reset" onPress={() => useStore.getState().restoreRecommendations()} /> : null}>
                  {picks.map((c) => (
                    <ChallengeCard key={c.id} challenge={c} done={doneToday.has(c.id)} onDismiss={() => useStore.getState().dismissRecommendation(c.id)} />
                  ))}
                </Section>
                <Section title="New daily missions"><Strip items={fresh} /></Section>
                {savedList.length ? <Section title="Saved for later"><Strip items={savedList} /></Section> : null}
                <Button variant="secondary" icon={Ticket} label="Enter a relay code" onPress={() => router.push('/relay')} />
                <Text variant="heading">All challenges</Text>
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon={SearchX} title="No matches" message="Try another word or category." action={<Button small variant="secondary" label="Clear filters" onPress={() => { setQuery(''); setCategory(null); }} />} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: space.lg + 2, gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { width: 148, minHeight: 148, gap: space.sm },
  weekly: { width: 220, gap: space.sm },
});
