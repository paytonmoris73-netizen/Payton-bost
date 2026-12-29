import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { targetsOf } from '@/assistant/apply';
import { describe } from '@/assistant/engine';
import type { Block, Context, Draft } from '@/assistant/types';
import { DateField, TimeField } from '@/components/forms/pickers';
import { Button, Chip, Field, Wrap, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { useWriteStatus, useSync } from '@/state/data';
import { useApply } from '@/state/useApply';
import { colors, radius, space } from '@/theme/tokens';

type ActionBlock = Extract<Block, { type: 'action' }>;

/** Says "Saved" only once the server has it. */
function Status({ block, context }: { block: ActionBlock; context: Context }) {
  const status = useWriteStatus();
  const { offline } = useSync();
  const targets = targetsOf(block.action);
  const removing = block.action.type === 'clearDone' || (block.action.type === 'delete' && block.action.target !== 'listItem');
  const exists = (t: (typeof targets)[number]) => (context[t.name as 'tasks'] as { id: string }[] | undefined)?.some((x) => x.id === t.id) ?? false;
  let message: string, color: string = colors.success;
  if (targets.some((t) => status.waiting(t.name, t.id))) {
    message = offline ? 'Saved on this device. It will sync when you’re online.' : 'Saving…';
    color = colors.warning;
  } else if (targets.some((t) => status.failed(t.name, t.id))) {
    message = 'Not saved: the server refused it.';
    color = colors.danger;
  } else if (removing) message = 'Deleted';
  else if (targets.every(exists)) message = 'Saved';
  else { message = 'No longer in your data'; color = colors.textMuted; }
  return <Text style={[text.label, { color }]} accessibilityLiveRegion="polite">{message}</Text>;
}

function Editor({ draft, context, onDone }: { draft: Draft; context: Context; onDone: (d: Draft) => void }) {
  const [d, setD] = useState(draft);
  const set = (patch: object) => setD((x) => ({ ...x, ...patch }) as Draft);
  return (
    <View style={{ gap: space.sm }}>
      <Field label="Title" value={d.title} onChangeText={(title) => set({ title })} maxLength={200} editable={d.kind !== 'listItems'} />
      {d.kind === 'task' && (
        <>
          <DateField label="Due" value={d.due} onChange={(due) => set({ due })} clearable />
          <Wrap>{context.priorities.map((p) => <Chip key={p.id} label={p.name} active={d.priority === p.id} onPress={() => set({ priority: p.id })} />)}</Wrap>
          <Wrap>{context.categories.map((c) => <Chip key={c} label={c} active={d.category === c} onPress={() => set({ category: d.category === c ? '' : c })} />)}</Wrap>
          <Wrap><Chip label="Remind me" active={!!d.remindAt} onPress={() => set({ remindAt: d.remindAt ? null : '09:00', due: d.due ?? context.today })} /></Wrap>
          {d.remindAt && <TimeField label="Reminder time" value={d.remindAt} onChange={(remindAt) => set({ remindAt })} />}
          <Field label="Description (optional)" value={d.description} onChangeText={(description) => set({ description })} maxLength={2000} />
        </>
      )}
      {(d.kind === 'reminder' || d.kind === 'event') && <DateField label="Date" value={d.date} onChange={(date) => date && set({ date })} />}
      {d.kind === 'reminder' && <TimeField label="Time" value={d.time} onChange={(time) => set({ time })} />}
      {d.kind === 'event' && (
        <>
          <TimeField label="Starts" value={d.start} onChange={(start) => set({ start })} />
          <TimeField label="Ends" value={d.end} onChange={(end) => set({ end })} />
        </>
      )}
      <Button title="Done editing" variant="glass" disabled={!d.title.trim()} onPress={() => onDone(d)} />
    </View>
  );
}

export function ActionCard({ block, context, onChange }: { block: ActionBlock; context: Context; onChange: (b: Block) => void }) {
  const apply = useApply(context);
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const { action } = block;
  const destructive = action.type === 'delete' || action.type === 'clearDone';
  const shared = action.type === 'create' && action.draft.kind === 'listItems' && (context.lists.find((l) => l.id === (action.draft as { listId: string }).listId)?.members.length ?? 0) > 1;

  const run = () => { if (apply(action)) onChange({ ...block, state: 'approved' }); };
  const approve = () => {
    // Deleting and changing things other people or your calendar rely on get a second check.
    if (destructive || action.type === 'event' || shared) {
      confirm({ title: destructive ? 'Delete for good?' : 'Make this change?', message: block.label, choices: [{ label: destructive ? 'Delete' : 'Confirm', danger: destructive, run }] });
    } else run();
  };

  return (
    <View style={[s.card, destructive && block.state === 'proposed' && { borderColor: colors.danger }]}>
      <Text style={[text.body, { color: colors.text }, block.state === 'rejected' && s.struck]}>{block.label}</Text>
      {block.state === 'approved' && <Status block={block} context={context} />}
      {block.state === 'rejected' && <Text style={text.caption}>Cancelled. Nothing changed.</Text>}
      {block.state === 'proposed' && (editing && action.type === 'create' ? (
        <Editor draft={action.draft} context={context} onDone={(draft) => { setEditing(false); onChange({ ...block, action: { ...action, draft }, label: describe(draft, context) }); }} />
      ) : (
        <Wrap>
          <Chip label={destructive ? 'Delete' : 'Confirm'} active onPress={approve} color={destructive ? colors.danger : undefined} />
          {action.type === 'create' && !['project', 'routine', 'list'].includes(action.draft.kind) && <Chip label="Edit" onPress={() => setEditing(true)} />}
          <Chip label="Cancel" onPress={() => onChange({ ...block, state: 'rejected' })} />
        </Wrap>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, padding: space.md, gap: space.sm, backgroundColor: colors.glass },
  struck: { textDecorationLine: 'line-through', color: colors.textMuted },
});
