import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { assistant } from '@/assistant';
import type { Proposal, Reply } from '@/assistant/types';
import { Button, Chip, Field, Header, IconButton, Row, Screen, Wrap, text } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/logic/validation';
import { useAssistantContext } from '@/state/useAssistantContext';
import { useActions } from '@/state/data';
import { colors, radius, space } from '@/theme/tokens';

const PROMPTS = ['Plan my day', 'Summarize this week', 'Organize my tasks', 'What’s overdue?', 'Checklist for packing', 'Study help'];

interface Turn extends Reply { id: number; question: string; applied: number[] }

export default function Assistant() {
  const context = useAssistantContext();
  const { save, newId } = useActions();
  const toast = useToast();
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const busy = useRef(false);
  const next = useRef(0);

  const ask = async (question: string) => {
    if (!question.trim() || busy.current) return;
    busy.current = true;
    setInput('');
    try {
      const reply = await assistant.respond(question, context);
      // Newest first, so the answer is in view; keep a short history.
      setTurns((t) => [{ ...reply, id: ++next.current, question, applied: [] }, ...t].slice(0, 10));
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      busy.current = false;
    }
  };

  const apply = (turn: Turn, p: Proposal, i: number) => {
    if (turn.applied.includes(i)) return;
    if (p.type === 'update') save('tasks', p.task);
    else {
      save('tasks', {
        id: newId(), title: p.title.slice(0, 200), priority: context.priorities[Math.floor(context.priorities.length / 2)].id, due: p.due, category: '',
        done: false, completedAt: null, createdAt: Date.now(), subtasks: p.subtasks.map((title) => ({ id: newId(), title: title.slice(0, 200), done: false })),
      });
    }
    setTurns((all) => all.map((t) => (t.id === turn.id ? { ...t, applied: [...t.applied, i] } : t)));
    toast('Done.');
  };

  return (
    <Screen>
      <Header title="Assistant" icon="sparkles" />
      <Text style={text.caption}>{assistant.disclosure}</Text>
      <Field label="Ask about your day…" value={input} onChangeText={setInput} onSubmitEditing={() => ask(input)} maxLength={500}
        right={<IconButton icon="arrow-up-circle" label="Ask" onPress={() => ask(input)} />} />
      <Wrap>{PROMPTS.map((p) => <Chip key={p} label={p} onPress={() => ask(p)} />)}</Wrap>
      {turns.map((turn) => (
        <View key={turn.id} style={{ gap: space.sm }} accessibilityLiveRegion="polite">
          <Text style={[text.label, { alignSelf: 'flex-end', backgroundColor: colors.glassStrong, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, overflow: 'hidden' }]}>{turn.question}</Text>
          <Text style={text.body} selectable>{turn.text}</Text>
          {turn.proposals.map((p, i) => (
            <Row key={i} title={p.why} right={turn.applied.includes(i) ? <Text style={[text.label, { color: colors.success }]}>Applied</Text> : <Chip label="Apply" onPress={() => apply(turn, p, i)} />} />
          ))}
          {turn.proposals.length > 1 && turn.applied.length < turn.proposals.length && <Button title="Apply all" variant="glass" onPress={() => turn.proposals.forEach((p, i) => apply(turn, p, i))} />}
        </View>
      ))}
    </Screen>
  );
}
