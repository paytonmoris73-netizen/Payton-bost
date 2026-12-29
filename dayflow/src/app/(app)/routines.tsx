import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, ChipRow, Empty, Header, IconButton, Loading, Progress, Row, Screen, Section } from '@/components/ui';
import { formatTime, toKey } from '@/logic/dates';
import { consistency, doneSteps, isActive, scheduledOn, stepsOf } from '@/logic/routines';
import { useData } from '@/state/data';
import { useNow } from '@/state/useNow';
import type { Routine } from '@/types';

type View_ = 'today' | 'all' | 'archived';

export default function Routines() {
  const today = toKey(useNow());
  const { items, ready } = useData('routines');
  const [view, setView] = useState<View_>('today');
  const sorted = [...items].sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99') || a.createdAt - b.createdAt);
  const shown = sorted.filter((r) =>
    view === 'archived' ? r.status === 'archived' : view === 'all' ? r.status !== 'archived' : isActive(r) && scheduledOn(r, today));

  const week = items.filter(isActive).reduce(
    (sum, r) => {
      const c = consistency(r, today, 7, toKey(new Date(r.createdAt)));
      return { done: sum.done + c.done, scheduled: sum.scheduled + c.scheduled };
    },
    { done: 0, scheduled: 0 },
  );

  const row = (r: Routine) => {
    const total = stepsOf(r).length;
    const done = doneSteps(r, today).length;
    const bits = [r.status === 'paused' && 'Paused', r.time && formatTime(r.time), r.duration && `${r.duration} min`, `${done}/${total} today`].filter(Boolean);
    return (
      <View key={r.id} style={{ gap: 6 }}>
        <Row title={r.title} subtitle={bits.join(' · ')} onPress={() => router.push({ pathname: '/routine/[id]', params: { id: r.id } })} />
        {view === 'today' && <Progress ratio={done / total} label={`${r.title} progress`} />}
      </View>
    );
  };

  return (
    <Screen>
      <Header title="Routines" back right={<IconButton icon="add" label="New routine" onPress={() => router.push('/routine-editor')} />} />
      <ChipRow>
        {(['today', 'all', 'archived'] as const).map((v) => <Chip key={v} label={v[0].toUpperCase() + v.slice(1)} active={view === v} onPress={() => setView(v)} />)}
      </ChipRow>
      {week.scheduled > 0 && (
        <>
          <Section title={`This week: ${week.done} of ${week.scheduled} done`} />
          <Progress ratio={week.done / week.scheduled} label="Weekly routine completion" />
        </>
      )}
      {!ready ? <Loading /> : shown.map(row)}
      {ready && !shown.length && (
        <Empty icon="repeat-outline" title={view === 'archived' ? 'Nothing archived' : items.length ? 'Nothing scheduled today' : 'No routines yet'} hint={items.length ? undefined : 'A morning, school or fitness routine is a good start.'} />
      )}
      {!items.length && <Button title="Create a routine" onPress={() => router.push('/routine-editor')} />}
    </Screen>
  );
}
