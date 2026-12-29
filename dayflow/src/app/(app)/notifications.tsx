import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Button, Empty, Header, IconButton, Row, Screen, Section, text } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { VerifyEmail } from '@/components/VerifyEmail';
import { formatRelative, formatTime, toKey } from '@/logic/dates';
import { errorMessage } from '@/logic/validation';
import { acceptInvite, cancelInvite, watchMyInvites } from '@/services/lists';
import { canAlert, permissionGranted, requestPermission } from '@/services/notifications';
import { useActions, useData } from '@/state/data';
import { openSource, useUpcoming } from '@/state/reminders';
import { useAccent } from '@/state/session';
import { space } from '@/theme/tokens';
import type { Invite } from '@/types';

const when = (at: number) => {
  const d = new Date(at);
  return `${formatRelative(toKey(d), toKey(new Date()))}, ${formatTime(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`)}`;
};

export default function NotificationCenter() {
  const { items } = useData('notifications');
  const { save } = useActions();
  const toast = useToast();
  const accent = useAccent();
  const upcoming = useUpcoming(7).slice(0, 5);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [allowed, setAllowed] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const history = [...items].sort((a, b) => b.at - a.at);
  const unread = history.filter((n) => !n.read);

  const [verifiedAt, setVerifiedAt] = useState(0);
  useEffect(() => watchMyInvites(setInvites), [verifiedAt]);
  useEffect(() => { void permissionGranted().then(setAllowed); }, []);

  const respond = async (i: Invite, accept: boolean) => {
    setBusy(i.id);
    try {
      if (accept) {
        await acceptInvite(i);
        toast(`You joined “${i.listTitle}”.`);
      } else await cancelInvite(i.id);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const header = (
    <View style={{ gap: space.md }}>
      <Header title="Notifications" back right={
        <>
          <IconButton icon="alarm-outline" label="Reminders" onPress={() => router.push('/reminders')} />
          <IconButton icon="settings-outline" label="Notification settings" onPress={() => router.push({ pathname: '/settings/[section]', params: { section: 'notifications' } })} />
        </>
      } />
      {!allowed && canAlert() && <Button title="Turn on alerts" variant="glass" onPress={async () => setAllowed(await requestPermission())} />}
      <VerifyEmail onVerified={() => setVerifiedAt(Date.now())} />
      {invites.map((i) => (
        <View key={i.id} style={{ gap: space.sm }}>
          <Text style={text.heading}>{i.fromName} invited you to “{i.listTitle}”</Text>
          <Text style={text.caption}>You’ll be able to {i.role === 'editor' ? 'add and check off items' : 'view items'}. Members see your name.</Text>
          <Button title="Accept invitation" busy={busy === i.id} onPress={() => respond(i, true)} />
          <Button title="Decline" variant="text" onPress={() => respond(i, false)} />
        </View>
      ))}
      {upcoming.length > 0 && <Section title="Coming up" />}
      {upcoming.map((d) => <Row key={d.id} icon="time-outline" title={d.title} subtitle={when(d.at)} onPress={() => openSource(d.kind, d.sourceId)} />)}
      <Section title={`History${unread.length ? ` · ${unread.length} unread` : ''}`} action={unread.length ? 'Mark all read' : undefined} onAction={() => unread.forEach((n) => save('notifications', { ...n, read: true }))} />
    </View>
  );

  return (
    <Screen scroll={false}>
      <FlatList
        data={history}
        keyExtractor={(n) => n.id}
        ListHeaderComponent={header}
        ListEmptyComponent={<Empty icon="notifications-off-outline" title="No notifications yet" hint="Reminders appear here when they come due." />}
        contentContainerStyle={{ paddingBottom: space.xxl }}
        renderItem={({ item: n }) => (
          <Row
            icon={n.read ? 'notifications-outline' : 'notifications'}
            title={<Text style={{ color: n.read ? undefined : accent.text }}>{n.title}</Text>}
            label={`${n.read ? '' : 'Unread: '}${n.title}`}
            subtitle={`${n.body} · ${when(n.at)}`}
            onPress={() => {
              if (!n.read) save('notifications', { ...n, read: true });
              if (n.kind !== 'sync') openSource(n.kind, n.sourceId);
            }}
          />
        )}
      />
    </Screen>
  );
}
