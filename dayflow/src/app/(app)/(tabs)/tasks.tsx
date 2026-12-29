import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { TaskRow } from '@/components/rows';
import { Chip, ChipRow, Empty, Field, Header, IconButton, Loading, Screen, useTabSpace } from '@/components/ui';
import { toKey } from '@/logic/dates';
import { filterTasks, type TaskFilter, type TaskSort } from '@/logic/tasks';
import { useData } from '@/state/data';
import { usePrefs } from '@/state/session';
import { useToggleTask } from '@/state/useToggleTask';
import { useNow } from '@/state/useNow';
import { space } from '@/theme/tokens';
import type { Task } from '@/types';

const FILTERS: [TaskFilter, string][] = [['all', 'All'], ['today', 'Today'], ['upcoming', 'Upcoming'], ['important', 'Important'], ['overdue', 'Overdue'], ['done', 'Done']];

const SORTS: [TaskSort, string][] = [['smart', 'Sort: Smart'], ['due', 'Due date'], ['priority', 'Priority'], ['created', 'Newest'], ['title', 'A–Z']];

export default function Tasks() {
  const tabSpace = useTabSpace();
  const today = toKey(useNow());
  const { items, ready } = useData('tasks');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<TaskSort>('smart');
  const levels = usePrefs().prefs.priorities;

  const categories = useMemo(() => [...new Set(items.map((t) => t.category).filter(Boolean))].sort(), [items]);
  const activeCategory = category && categories.includes(category) ? category : null;
  const shown = useMemo(() => filterTasks(items, today, { filter, query, category: activeCategory, sort, levels }), [items, filter, query, activeCategory, sort, levels, today]);

  const toggle = useToggleTask();
  const open = useCallback((t: Task) => router.push({ pathname: '/task', params: { id: t.id } }), []);

  return (
    <Screen scroll={false}>
      <Header title="Tasks" icon="checkbox" right={
        <>
          <IconButton icon="folder-open-outline" label="Projects" onPress={() => router.push('/projects')} />
          <IconButton icon="options-outline" label="Categories and priorities" onPress={() => router.push('/task-settings')} />
          <IconButton icon="add" label="Add Task" onPress={() => router.push('/task')} />
        </>
      } />
      <Field label="Search tasks" icon="search-outline" value={query} onChangeText={setQuery} />
      <ChipRow>{FILTERS.map(([key, label]) => <Chip key={key} label={label} active={filter === key} onPress={() => setFilter(key)} />)}</ChipRow>
      {categories.length > 0 && (
        <ChipRow>{categories.map((c) => <Chip key={c} label={`# ${c}`} active={activeCategory === c} onPress={() => setCategory(activeCategory === c ? null : c)} />)}</ChipRow>
      )}
      <ChipRow>{SORTS.map(([key, label]) => <Chip key={key} label={label} active={sort === key} onPress={() => setSort(key)} />)}</ChipRow>
      <View style={{ flex: 1 }}>
        {!ready ? <Loading /> : (
          <FlatList
            data={shown}
            keyExtractor={(t) => t.id}
            renderItem={({ item }) => <TaskRow task={item} today={today} onToggle={toggle} onOpen={open} />}
            ListEmptyComponent={<Empty icon="checkbox-outline" title={items.length ? 'No matching tasks' : 'No tasks yet'} hint={items.length ? 'Try another filter.' : 'Add the first thing on your mind.'} />}
            contentContainerStyle={{ paddingBottom: 90 + space.lg + tabSpace }}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
    </Screen>
  );
}
