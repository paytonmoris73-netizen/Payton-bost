import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { planBlock } from '@/assistant/engine';
import { commitments, conflicts, toMinutes, toTime } from '@/assistant/schedule';
import type { Block, Context, Slot } from '@/assistant/types';
import { TimeField } from '@/components/forms/pickers';
import { Button, Chip, IconButton, Row, Wrap, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { formatRelative, formatTime } from '@/logic/dates';
import { openSource } from '@/state/reminders';
import { useWriteStatus } from '@/state/data';
import { useApply } from '@/state/useApply';
import { colors, radius, space } from '@/theme/tokens';

type PlanBlockT = Extract<Block, { type: 'plan' }>;
const DURATIONS = [15, 30, 45, 60, 90, 120];
const span = (s: { start: string; end: string }) => `${formatTime(s.start)} – ${formatTime(s.end)}`;
/** Fixed per plan and slot, so accepting twice can't create duplicates. */
const eventId = (plan: PlanBlockT, slot: Slot) => `plan-${plan.id}-${slot.id}`;

export function PlanCard({ block, context, onChange }: { block: PlanBlockT; context: Context; onChange: (b: Block) => void }) {
  const apply = useApply(context);
  const confirm = useConfirm();
  const toast = useToast();
  const status = useWriteStatus();
  const [editing, setEditing] = useState<string | null>(null);
  const proposed = block.state === 'proposed';
  // Read live, so changes made since the plan was drawn still show as conflicts.
  const fixed = commitments(context, block.date).filter((b) => !block.slots.some((s) => eventId(block, s) === b.id));
  const clashes = block.state === 'rejected' ? [] : conflicts(block.slots, fixed).filter((c) => block.slots.some((s) => c.includes(`“${s.title}”`)));
  const update = (id: string, patch: Partial<Slot>) => onChange({ ...block, slots: block.slots.map((s) => (s.id === id ? { ...s, ...patch } : s)).sort((a, b) => a.start.localeCompare(b.start)) });
  const resize = (slot: Slot, start: string, minutes: number) => update(slot.id, { start, end: toTime(Math.min(1439, toMinutes(start) + minutes)) });

  const accept = () => {
    const run = () => {
      for (const s of block.slots) {
        if (!apply({ type: 'create', id: eventId(block, s), draft: { kind: 'event', title: s.title, date: s.date, start: s.start, end: s.end } })) return;
      }
      onChange({ ...block, state: 'approved' });
    };
    if (clashes.length) confirm({ title: 'Add despite conflicts?', message: clashes.slice(0, 4).join('\n'), choices: [{ label: 'Add anyway', run }] });
    else confirm({ title: 'Add this schedule to your calendar?', message: `${block.slots.length} new event${block.slots.length === 1 ? '' : 's'}. Existing events aren’t changed.`, choices: [{ label: 'Add to calendar', run }] });
  };
  const regenerate = () => {
    const next = planBlock(context, block.date, { from: block.from, to: block.to, variant: block.variant + 1, focus: block.focus });
    const same = JSON.stringify(next.slots.map((s) => [s.title, s.start])) === JSON.stringify(block.slots.map((s) => [s.title, s.start]));
    if (same) toast('That’s the only arrangement that fits right now.');
    onChange({ ...next, id: block.id });
  };
  const waiting = block.state === 'approved' && block.slots.some((s) => status.waiting('events', eventId(block, s)));

  return (
    <View style={s.card}>
      <Text style={text.heading}>Plan for {formatRelative(block.date, context.today)}</Text>
      <Text style={text.caption}>Suggestions between {formatTime(block.from)} and {formatTime(block.to)}. Durations are estimates.</Text>
      {fixed.map((b) => (
        <Row key={b.id} icon={b.kind === 'event' ? 'calendar-outline' : 'repeat-outline'} title={b.title} subtitle={`${span(b)} · already ${b.kind === 'event' ? 'on your calendar' : 'a routine'}`} onPress={() => openSource(b.kind, b.id)} />
      ))}
      {block.slots.map((slot) => (
        <View key={slot.id}>
          <Row
            icon="sparkles-outline" title={slot.title} subtitle={`${span(slot)} · ${toMinutes(slot.end) - toMinutes(slot.start)} min · suggested`}
            right={proposed ? (
              <View style={{ flexDirection: 'row' }}>
                <IconButton icon="create-outline" label={`Edit ${slot.title}`} onPress={() => setEditing(editing === slot.id ? null : slot.id)} />
                <IconButton icon="close" label={`Remove ${slot.title}`} onPress={() => onChange({ ...block, slots: block.slots.filter((x) => x.id !== slot.id) })} />
              </View>
            ) : undefined}
          />
          {proposed && editing === slot.id && (
            <View style={{ gap: space.sm, paddingVertical: space.sm }}>
              <TimeField label="Starts" value={slot.start} onChange={(start) => resize(slot, start, toMinutes(slot.end) - toMinutes(slot.start))} />
              <Wrap>{DURATIONS.map((m) => <Chip key={m} label={`${m} min`} active={toMinutes(slot.end) - toMinutes(slot.start) === m} onPress={() => resize(slot, slot.start, m)} />)}</Wrap>
            </View>
          )}
        </View>
      ))}
      {!block.slots.length && <Text style={text.caption}>No suggestions.</Text>}
      {clashes.length > 0 && block.state === 'proposed' && <Text style={[text.label, { color: colors.warning }]}>Conflicts: {clashes.slice(0, 3).join('; ')}</Text>}
      {block.skipped.length > 0 && <Text style={text.caption}>Didn’t fit: {block.skipped.slice(0, 5).join(', ')}</Text>}
      {proposed && (
        <>
          {block.slots.length > 0 && <Button title="Accept plan" onPress={accept} />}
          <Wrap>
            <Chip label="Regenerate" onPress={regenerate} />
            <Chip label="Reject" onPress={() => onChange({ ...block, state: 'rejected' })} />
          </Wrap>
        </>
      )}
      {block.state === 'approved' && <Text style={[text.label, { color: waiting ? colors.warning : colors.success }]}>{waiting ? 'Saving to your calendar…' : 'Added to your calendar'}</Text>}
      {block.state === 'rejected' && <Text style={text.caption}>Plan rejected. Nothing changed.</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, padding: space.md, gap: space.sm },
});
