import { router } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { ChallengeCard } from '@/components/ChallengeCard';
import { Segmented, EmptyState } from '@/components/Controls';
import { Sparkles } from '@/components/icons';
import { Header, Screen } from '@/components/Screen';
import { findChallenge, useStore } from '@/store';
import { useToday } from '@/store/hooks';

type Tab = 'active' | 'own' | 'done' | 'archived';

const EMPTY: Record<Tab, string> = {
  active: 'Challenges you start appear here, including paused ones.',
  own: 'Challenges you create appear here.',
  done: 'Missions you complete today appear here.',
  archived: 'Archived challenges are kept here.',
};

export default function Mine() {
  const [tab, setTab] = useState<Tab>('active');
  const today = useToday();
  const active = useStore((s) => s.active);
  const custom = useStore((s) => s.custom);
  const completions = useStore((s) => s.completions);
  const doneIds = completions.filter((c) => c.dateKey === today).map((c) => c.challengeId);
  const ids = {
    active: active.map((a) => a.challengeId),
    own: custom.filter((c) => !c.archived).map((c) => c.id),
    done: doneIds,
    archived: custom.filter((c) => c.archived).map((c) => c.id),
  }[tab];
  const list = ids.map((id) => findChallenge(custom, id)).filter((c) => !!c);

  return (
    <Screen>
      <Header title="My challenges" back right={<Button small variant="secondary" label="Create" onPress={() => router.push('/create')} />} />
      <Segmented value={tab} onChange={setTab} options={[{ id: 'active', label: 'Active' }, { id: 'own', label: 'Mine' }, { id: 'done', label: 'Today' }, { id: 'archived', label: 'Archive' }]} />
      {list.length ? (
        list.map((c) => <ChallengeCard key={c.id} challenge={c} done={doneIds.includes(c.id)} />)
      ) : (
        <EmptyState icon={Sparkles} title="Nothing here yet" message={EMPTY[tab]} />
      )}
    </Screen>
  );
}
