import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { TaskRow } from '@/components/rows';
import { Chip, ChipRow, Empty, Fab, Field, Header, Loading, Screen } from '@/components/ui';
import { toKey } from '@/logic/dates';
import { filterTasks, type TaskFilter } from '@/logic/tasks';
import { useActions, useData } from '@/state/data';
import { useNow } from '@/state/useNow';
import { space } from '@/theme/tokens';
import type { Task } from '@/types';

const FILTERS: [TaskFilter, string][] = [['all', 'All'], ['today', 'Today'], ['important', 'Important'], ['overdue', 'Overdue'], ['done', 'Done']];

export default function Tasks() {
  const today = toKey(useNow());
  const { items, ready } = useData('tasks');
  const { save } = useActions();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);

  const categories = useMemo(() => [...new Set(items.map((t) => t.category).filter(Boolean))].sort(), [items]);
  const activeCategory = category && categories.includes(category) ? category : null;
  const shown = useMemo(() => filterTasks(items, filter, query, activeCategory, today), [items, filter, query, activeCategory, today]);

  const toggle = useCallback((t: Task) => save('tasks', { ...t, done: !t.done, completedAt: t.done ? null : Date.now() }), [save]);
  const open = useCallback((t: Task) => router.push({ pathname: '/task', params: { id: t.id } }), []);

  return (
    <Screen scroll={false}>
      <Header title="Tasks" icon="checkbox" />
      <Field label="Search tasks" icon="search-outline" value={query} onChangeText={setQuery} />
      <ChipRow>{FILTERS.map(([key, label]) => <Chip key={key} label={label} active={filter === key} onPress={() => setFilter(key)} />)}</ChipRow>
      {categories.length > 0 && (
        <ChipRow>{categories.map((c) => <Chip key={c} label={`# ${c}`} active={activeCategory === c} onPress={() => setCategory(activeCategory === c ? null : c)} />)}</ChipRow>
      )}
      <View style={{ flex: 1 }}>
        {!ready ? <Loading /> : (
          <FlatList
            data={shown}
            keyExtractor={(t) => t.id}
            renderItem={({ item }) => <TaskRow task={item} today={today} onToggle={toggle} onOpen={open} />}
            ListEmptyComponent={<Empty icon="checkbox-outline" title={items.length ? 'No matching tasks' : 'No tasks yet'} hint={items.length ? 'Try another filter.' : 'Add the first thing on your mind.'} />}
            contentContainerStyle={{ paddingBottom: 90 + space.lg }}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
      <Fab label="Add Task" onPress={() => router.push('/task')} />
    </Screen>
  );
}
