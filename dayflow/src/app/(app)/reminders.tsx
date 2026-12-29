import { router } from 'expo-router';
import { Empty, Header, IconButton, Loading, Row, Screen } from '@/components/ui';
import { formatLong, formatTime } from '@/logic/dates';
import { useData } from '@/state/data';

export default function Reminders() {
  const { items, ready } = useData('reminders');
  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done) || `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  return (
    <Screen>
      <Header title="Reminders" back right={<IconButton icon="add" label="New reminder" onPress={() => router.push('/reminder')} />} />
      {!ready ? <Loading /> : !items.length && <Empty icon="alarm-outline" title="No reminders" hint="Add a one-off or repeating reminder." />}
      {sorted.map((r) => (
        <Row
          key={r.id}
          title={r.title}
          subtitle={`${r.done ? 'Done · ' : ''}${formatLong(r.date)} at ${formatTime(r.time)}${r.repeat !== 'none' ? ` · ${r.repeat}` : ''}`}
          onPress={() => router.push({ pathname: '/reminder', params: { id: r.id } })}
        />
      ))}
    </Screen>
  );
}
