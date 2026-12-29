import { router } from 'expo-router';
import { useState } from 'react';
import { Chip, ChipRow, Empty, Field, Header, IconButton, Loading, Row, Screen } from '@/components/ui';
import { useActions, useData } from '@/state/data';
import { useSession } from '@/state/session';
import type { SharedList } from '@/types';
import { newList } from '@/logic/lists';

const STARTERS = ['Groceries', 'Shopping', 'Household', 'Packing', 'Group project'];

export default function Lists() {
  const { user, profile } = useSession();
  const { items, ready } = useData('lists');
  const { saveList, newId } = useActions();
  const [title, setTitle] = useState('');

  const add = (name = title) => {
    if (!name.trim()) return;
    const list: SharedList = newList(newId(), name, user!.uid, profile?.name || user!.email || 'Me');
    saveList(list);
    setTitle('');
    router.push({ pathname: '/list/[id]', params: { id: list.id } });
  };

  return (
    <Screen>
      <Header title="Lists" back />
      <Field label="New list" value={title} onChangeText={setTitle} onSubmitEditing={() => add()} maxLength={100} right={<IconButton icon="add" label="Create list" onPress={() => add()} />} />
      <ChipRow>{STARTERS.filter((s) => ready && !items.some((l) => l.title === s)).map((s) => <Chip key={s} label={s} onPress={() => add(s)} />)}</ChipRow>
      {!ready ? <Loading /> : !items.length && <Empty icon="list-outline" title="No lists yet" hint="Lists are private until you invite someone." />}
      {[...items].sort((a, b) => b.createdAt - a.createdAt).map((l) => {
        const open = Object.values(l.items ?? {}).filter((i) => !i.done).length;
        const others = l.members.length - 1;
        return (
          <Row
            key={l.id}
            icon={others ? 'people-outline' : 'list-outline'}
            title={l.title}
            subtitle={`${open} to do · ${l.ownerId !== user!.uid ? `shared by ${l.names[l.ownerId] ?? 'someone'}` : others ? `shared with ${others}` : 'private'}`}
            onPress={() => router.push({ pathname: '/list/[id]', params: { id: l.id } })}
          />
        );
      })}
    </Screen>
  );
}
