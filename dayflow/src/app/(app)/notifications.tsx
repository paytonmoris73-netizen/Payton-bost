import { router } from 'expo-router';
import { Text } from 'react-native';
import { EventRow } from '@/components/rows';
import { Card, Empty, Header, Screen, Section, text } from '@/components/ui';
import { formatRelative, toKey } from '@/logic/dates';
import { eventsOn } from '@/logic/recurrence';
import { compareTasks, isOverdue } from '@/logic/tasks';
import { useData } from '@/state/data';
import { useNow } from '@/state/useNow';

export default function NotificationCenter() {
  const today = toKey(useNow());
  const { items: tasks } = useData('tasks');
  const { items: events } = useData('events');
  const due = tasks.filter((t) => isOverdue(t, today) || (!t.done && t.due === today)).sort(compareTasks);
  const todays = eventsOn(events, today);
  return (
    <Screen>
      <Header title="Notifications" back />
      {!due.length && !todays.length && <Empty icon="notifications-off-outline" title="Nothing needs you right now" />}
      {due.length > 0 && <Section title="Tasks to look at" />}
      {due.map((t) => (
        <Card key={t.id} onPress={() => router.push({ pathname: '/task', params: { id: t.id } })}>
          <Text style={text.heading}>{t.title}</Text>
          <Text style={text.caption}>{isOverdue(t, today) ? `Overdue since ${formatRelative(t.due!, today)}` : 'Due today'}</Text>
        </Card>
      ))}
      {todays.length > 0 && <Section title="Today’s events" />}
      {todays.map((e) => <EventRow key={e.id} event={e} onPress={() => router.push({ pathname: '/event', params: { id: e.id, date: today } })} />)}
    </Screen>
  );
}
