import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Empty, Field, Header, IconButton, Loading, Progress, Row, Screen } from '@/components/ui';
import { formatLong, toKey } from '@/logic/dates';
import { projectStats } from '@/logic/tasks';
import { useActions, useData } from '@/state/data';

export default function Projects() {
  const { items, ready } = useData('projects');
  const { items: tasks } = useData('tasks');
  const { save, newId } = useActions();
  const [title, setTitle] = useState('');
  const today = toKey(new Date());

  const add = () => {
    if (!title.trim()) return;
    const id = newId();
    save('projects', { id, title: title.trim(), description: '', due: null, createdAt: Date.now() });
    setTitle('');
    router.push({ pathname: '/project/[id]', params: { id } });
  };

  return (
    <Screen>
      <Header title="Projects" back />
      <Field label="New project" value={title} onChangeText={setTitle} onSubmitEditing={add} maxLength={100} right={<IconButton icon="add" label="Create project" onPress={add} />} />
      {!ready ? <Loading /> : !items.length && <Empty icon="folder-open-outline" title="No projects yet" hint="Group related tasks and watch them progress." />}
      {[...items].sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || b.createdAt - a.createdAt).map((p) => {
        const s = projectStats(tasks, p.id, today);
        return (
          <View key={p.id} style={{ gap: 6 }}>
            <Row
              title={p.title}
              subtitle={`${s.done} of ${s.total} done${s.overdue ? ` · ${s.overdue} overdue` : ''}${p.due ? ` · due ${formatLong(p.due)}` : ''}`}
              onPress={() => router.push({ pathname: '/project/[id]', params: { id: p.id } })}
            />
            <Progress ratio={s.ratio} label={`${p.title} progress`} />
          </View>
        );
      })}
    </Screen>
  );
}
