import { router } from 'expo-router';
import { Bell, Settings2 } from '@/components/icons';
import { useEffect } from 'react';
import { Button } from '@/components/Button';
import { EmptyState, Row } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { shortDate, toDateKey } from '@/domain/dates';
import { useStore } from '@/store';
import { useDailyDrop, useStats } from '@/store/hooks';

export default function Inbox() {
  const inbox = useStore((s) => s.inbox);
  const { selected } = useDailyDrop();
  const { stats } = useStats();
  // Mark as read on leaving, so new items are still distinguishable while viewing.
  useEffect(() => () => useStore.getState().markInboxRead(), []);

  return (
    <Screen>
      <Header title="Notifications" back />
      {!stats.doneToday ? (
        <Glass>
          <Row icon={Bell} title="Today’s Daily Drop" detail={selected?.title ?? 'Three missions are waiting. Choose one.'} onPress={() => router.push('/today')} last />
        </Glass>
      ) : null}
      {inbox.length ? (
        <Glass>
          {inbox.map((i, n) => (
            <Row
              key={i.id}
              title={i.body}
              detail={`${i.title} · ${shortDate(toDateKey(new Date(i.at)))}`}
              onPress={() => router.push('/achievements')}
              right={i.read ? null : <Text variant="caption" tone="ice">New</Text>}
              last={n === inbox.length - 1}
            />
          ))}
        </Glass>
      ) : (
        <EmptyState icon={Bell} title="All quiet" message="Achievements you unlock are listed here." />
      )}
      <Button variant="secondary" icon={Settings2} label="Notification settings" onPress={() => router.push('/settings/notifications')} />
    </Screen>
  );
}
