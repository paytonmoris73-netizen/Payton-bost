import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Chip, Field, Header, Icon, IconButton, Row, Screen, Section, Touch, Wrap, Empty, text } from '@/components/ui';
import { UpgradeCard } from '@/components/plans/Upgrade';
import { FREE_SHARED_LISTS } from '@/config/plans';
import { SwipeRow } from '@/components/ui/SwipeRow';
import { tick } from '@/services/haptics';
import { useConfirm } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { addItem, roleOf, sortedItems } from '@/logic/lists';
import { errorMessage } from '@/logic/validation';
import { cancelInvite, cancelInvitesFor, invite, removeMember, watchSentInvites } from '@/services/lists';
import { useActions, useData } from '@/state/data';
import { usePlan, useSession } from '@/state/session';
import { colors, space, radius } from '@/theme/tokens';
import type { Invite, Role, SharedList } from '@/types';

export default function ListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, ready } = useData('lists');
  const list = items.find((l) => l.id === id);
  if (!list) return <Screen><Header title={ready ? 'List not available' : 'Loading…'} back />{ready && <Empty icon="lock-closed-outline" title="This list isn’t available" hint="It may have been deleted, or you no longer have access." />}</Screen>;
  return <Detail key={list.id} list={list} />;
}

function Detail({ list }: { list: SharedList }) {
  const uid = useSession().user!.uid;
  const { saveList, removeList, newId } = useActions();
  const confirm = useConfirm();
  const toast = useToast();
  const [item, setItem] = useState('');
  const [title, setTitle] = useState(list.title);
  const role = roleOf(list, uid);
  const canEdit = role !== 'viewer';
  const items = sortedItems(list);

  const add = () => {
    if (!item.trim()) return;
    if (items.length >= 300) return toast('A list holds up to 300 items.');
    saveList(addItem(list, newId(), item, uid));
    setItem('');
  };
  const check = (key: string) => (tick(), saveList({ ...list, items: { ...list.items, [key]: { ...list.items[key], done: !list.items[key].done } } }));
  // The newest copy: someone else may edit the list while the confirmation is open.
  const latest = useRef(list);
  latest.current = list;
  const drop = (key: string) => {
    const { [key]: _gone, ...rest } = latest.current.items;
    saveList({ ...latest.current, items: rest });
  };

  return (
    <Screen>
      <Header title={list.title} back />
      {role !== 'owner' && <Text style={text.caption}>Shared by {list.names[list.ownerId] ?? 'the owner'} · you can {canEdit ? 'edit items' : 'view only'}</Text>}
      {canEdit && <Field label="Add an item" value={item} onChangeText={setItem} onSubmitEditing={add} submitBehavior="submit" maxLength={200} right={<IconButton icon="add" label="Add item" onPress={add} />} />}
      {!items.length && <Empty icon="list-outline" title="Nothing on this list" />}
      {items.map(([key, i]) => (
        <SwipeRow
          key={key}
          right={canEdit ? { label: i.done ? 'Uncheck' : 'Done', icon: i.done ? 'arrow-undo' : 'checkmark', color: colors.success, run: () => check(key) } : undefined}
          left={canEdit ? { label: 'Remove', icon: 'trash-outline', color: colors.danger, run: () => confirm({ title: 'Remove this item?', message: i.title, choices: [{ label: 'Remove', danger: true, run: () => drop(key) }] }) } : undefined}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.sm, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, borderTopColor: colors.borderStrong, borderRadius: radius.md }}>
            <Touch disabled={!canEdit} accessibilityRole="checkbox" accessibilityState={{ checked: i.done }} accessibilityLabel={`${i.done ? 'Uncheck' : 'Check'} ${i.title}`} onPress={() => check(key)} style={{ paddingVertical: space.md }}>
              <Icon name={i.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={i.done ? colors.success : colors.textMuted} />
            </Touch>
            <View style={{ flex: 1 }}>
              <Text style={[text.heading, i.done && { textDecorationLine: 'line-through', color: colors.textMuted }]}>{i.title}</Text>
              {list.members.length > 1 && <Text style={text.caption}>Added by {i.by === uid ? 'you' : list.names[i.by] ?? 'a former member'}</Text>}
            </View>
            {canEdit && <IconButton icon="close" label={`Remove ${i.title}`} color={colors.textMuted} onPress={() => drop(key)} />}
          </View>
        </SwipeRow>
      ))}

      {role === 'owner' ? <Sharing list={list} /> : (
        <Button title="Leave list" variant="danger" onPress={() => confirm({ title: 'Leave this list?', message: 'You’ll need a new invitation to get back in.', choices: [{ label: 'Leave', danger: true, run: () => void removeMember(list.id, uid).then(() => router.back(), (e) => toast(errorMessage(e))) }] })} />
      )}

      {role === 'owner' && (
        <>
          <Section title="List settings" />
          <Field label="List name" value={title} onChangeText={setTitle} maxLength={100} />
          {title.trim() !== list.title && <Button title="Rename list" variant="glass" disabled={!title.trim()} onPress={() => saveList({ ...list, title: title.trim() })} />}
          <Button title="Delete list" variant="danger" onPress={() => confirm({ title: `Delete “${list.title}”?`, message: list.members.length > 1 ? 'Everyone it’s shared with loses it.' : undefined, choices: [{ label: 'Delete list', danger: true, run: () => { void cancelInvitesFor(list.id).catch(() => {}); removeList(list.id); router.back(); } }] })} />
        </>
      )}
    </Screen>
  );
}

/** Sharing is opt-in: nothing here happens until the owner sends an invitation. */
function Sharing({ list }: { list: SharedList }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('editor');
  const [sent, setSent] = useState<Invite[]>([]);
  const [busy, setBusy] = useState(false);
  const { plus } = usePlan();
  const uid = useSession().user!.uid;
  const lists = useData('lists').items;
  // Lists already shared, or with an invitation out, can always be managed.
  const alreadyShared = list.members.length > 1 || sent.length > 0;
  const atLimit = !plus && !alreadyShared && lists.filter((l) => l.ownerId === uid && l.members.length > 1).length >= FREE_SHARED_LISTS;

  useEffect(() => watchSentInvites(list.id, setSent), [list.id]);

  const run = async (action: () => Promise<unknown>, ok?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      if (ok) toast(ok);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Section title="Sharing" />
      {list.members.filter((m) => m !== list.ownerId).map((m) => (
        <Row
          key={m} icon="person-outline" title={list.names[m] ?? 'Member'} subtitle={list.roles[m] === 'viewer' ? 'Can view' : 'Can edit'}
          right={<IconButton icon="person-remove-outline" label={`Remove ${list.names[m] ?? 'member'}`} onPress={() => confirm({ title: `Remove ${list.names[m] ?? 'this member'}?`, choices: [{ label: 'Remove', danger: true, run: () => void run(() => removeMember(list.id, m), 'Removed.') }] })} />}
        />
      ))}
      {sent.map((i) => <Row key={i.id} icon="mail-outline" title={i.to} subtitle="Invitation pending" right={<IconButton icon="close" label={`Cancel invitation to ${i.to}`} onPress={() => void run(() => cancelInvite(i.id))} />} />)}
      {atLimit ? <UpgradeCard feature="sharing" /> : (
        <>
          <Field label="Invite by email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" maxLength={320} />
          <Wrap>
            <Chip label="Can edit" active={role === 'editor'} onPress={() => setRole('editor')} />
            <Chip label="View only" active={role === 'viewer'} onPress={() => setRole('viewer')} />
          </Wrap>
          <Button title="Send invitation" busy={busy} disabled={!email.trim()} onPress={() => run(async () => { await invite(list, email, role); setEmail(''); }, 'Invitation saved. They’ll see it in DAYFLOW.')} />
          <Text style={text.caption}>No email is sent. The invitation appears in their Notifications once they sign in with that address and verify it.</Text>
        </>
      )}
    </>
  );
}
