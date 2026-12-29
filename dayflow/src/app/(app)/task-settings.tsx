import { useState } from 'react';
import { Text, View } from 'react-native';
import { Field, Header, IconButton, Row, Screen, Section, text } from '@/components/ui';
import { useActions, useData } from '@/state/data';
import { usePrefs } from '@/state/session';
import { space } from '@/theme/tokens';

const COLORS = ['#FF6B72', '#FFC65C', '#5BD6A2', '#4C6FE8', '#7E62E0', '#878DA3'];

export default function TaskSettings() {
  const { prefs, savePrefs } = usePrefs();
  const { items: tasks } = useData('tasks');
  const { save, newId } = useActions();
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const levels = prefs.priorities;

  const addCategory = () => {
    const name = category.trim();
    if (name && !prefs.categories.includes(name)) savePrefs({ categories: [...prefs.categories, name] });
    setCategory('');
  };
  // Removing a category also clears it from tasks, so it doesn't linger as a filter.
  const removeCategory = (name: string) => {
    savePrefs({ categories: prefs.categories.filter((c) => c !== name) });
    tasks.filter((t) => t.category === name).forEach((t) => save('tasks', { ...t, category: '' }));
  };
  const addPriority = () => {
    if (!priority.trim() || levels.length >= 8) return;
    savePrefs({ priorities: [...levels, { id: newId(), name: priority.trim(), color: COLORS[levels.length % COLORS.length] }] });
    setPriority('');
  };
  const move = (i: number) => {
    const next = [...levels];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    savePrefs({ priorities: next });
  };

  return (
    <Screen>
      <Header title="Organize tasks" back />
      <Section title="Categories" />
      {prefs.categories.map((c) => <Row key={c} title={c} right={<IconButton icon="trash-outline" label={`Delete category ${c}`} onPress={() => removeCategory(c)} />} />)}
      <Field label="New category" value={category} onChangeText={setCategory} onSubmitEditing={addCategory} maxLength={40} right={<IconButton icon="add" label="Add category" onPress={addCategory} />} />
      <Section title="Priority levels" />
      <Text style={text.caption}>Most important first. “Important” shows the top level.</Text>
      {levels.map((p, i) => (
        <Row
          key={p.id}
          title={<Text style={{ color: p.color }}>{p.name}</Text>}
          right={
            <View style={{ flexDirection: 'row', gap: space.xs }}>
              {i > 0 && <IconButton icon="arrow-up" label={`Move ${p.name} up`} onPress={() => move(i)} />}
              {levels.length > 1 && <IconButton icon="trash-outline" label={`Delete priority ${p.name}`} onPress={() => savePrefs({ priorities: levels.filter((x) => x.id !== p.id) })} />}
            </View>
          }
        />
      ))}
      {levels.length < 8 && <Field label="New priority level" value={priority} onChangeText={setPriority} onSubmitEditing={addPriority} maxLength={24} right={<IconButton icon="add" label="Add priority" onPress={addPriority} />} />}
    </Screen>
  );
}
