import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Empty, Field, Header, Icon, IconButton, Screen, Touch, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { addDays, toKey } from '@/logic/dates';
import { useActions, useData } from '@/state/data';
import { useAccent } from '@/state/session';
import { useNow } from '@/state/useNow';
import { colors, space } from '@/theme/tokens';

export default function Routines() {
  const today = toKey(useNow());
  const accent = useAccent();
  const confirm = useConfirm();
  const { items } = useData('routines');
  const { save, remove, newId } = useActions();
  const [title, setTitle] = useState('');
  const sorted = [...items].sort((a, b) => a.createdAt - b.createdAt);

  const add = () => {
    if (!title.trim()) return;
    save('routines', { id: newId(), title: title.trim(), doneOn: [], createdAt: Date.now() });
    setTitle('');
  };

  return (
    <Screen>
      <Header title="Routines" back />
      <Field label="New daily habit" value={title} onChangeText={setTitle} onSubmitEditing={add} maxLength={100} right={<IconButton icon="add" label="Add habit" onPress={add} />} />
      {!sorted.length && <Empty icon="repeat-outline" title="No routines yet" hint="Add something you want to do every day." />}
      {sorted.map((r) => {
        const done = r.doneOn.includes(today);
        let streak = 0;
        for (let d = done ? today : addDays(today, -1); r.doneOn.includes(d); d = addDays(d, -1)) streak++;
        return (
          <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Touch
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={`${done ? 'Undo' : 'Complete'} ${r.title}`}
              // Keep a year of history; enough for streaks without unbounded documents.
              onPress={() => save('routines', { ...r, doneOn: done ? r.doneOn.filter((d) => d !== today) : [...r.doneOn, today].slice(-366) })}
            >
              <Icon name={done ? 'checkmark-circle' : 'ellipse-outline'} size={30} color={done ? accent.solid : colors.textMuted} />
            </Touch>
            <View style={{ flex: 1 }}>
              <Text style={text.heading}>{r.title}</Text>
              <Text style={text.caption}>{streak ? `${streak}-day streak` : 'Start a streak today'}</Text>
            </View>
            <IconButton icon="trash-outline" label={`Delete ${r.title}`} color={colors.textMuted} onPress={() => confirm({ title: `Delete “${r.title}”?`, choices: [{ label: 'Delete', danger: true, run: () => remove('routines', r.id) }] })} />
          </Card>
        );
      })}
    </Screen>
  );
}
