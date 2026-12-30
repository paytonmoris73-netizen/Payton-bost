import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { describe } from '@/assistant/engine';
import type { Action, Block, Context, RefKind } from '@/assistant/types';
import { UpgradeCard } from '@/components/plans/Upgrade';
import { TaskRow } from '@/components/rows';
import { Chip, IconButton, Row, Wrap, text, type IconName } from '@/components/ui';
import { formatRelative, formatTime } from '@/logic/dates';
import { openSource } from '@/state/reminders';
import { useToggleTask } from '@/state/useToggleTask';
import { useApply } from '@/state/useApply';
import { useData } from '@/state/data';
import { colors, space } from '@/theme/tokens';
import type { Task } from '@/types';
import { ActionCard } from './ActionCard';
import { PlanCard } from './PlanCard';

const ICONS: Record<RefKind, IconName> = { task: 'checkbox-outline', note: 'document-text-outline', idea: 'bulb-outline', event: 'calendar-outline', routine: 'repeat-outline', list: 'list-outline', project: 'folder-outline', reminder: 'alarm-outline' };

export function openRef(kind: RefKind, id: string) {
  if (kind === 'note' || kind === 'idea') router.push({ pathname: '/note/[id]', params: { id } });
  else if (kind === 'list') router.push({ pathname: '/list/[id]', params: { id } });
  else if (kind === 'project') router.push({ pathname: '/project/[id]', params: { id } });
  else openSource(kind, id);
}

const openTask = (t: Task) => openSource('task', t.id);
const Title = ({ children }: { children: string }) => <Text style={text.caption}>{children}</Text>;

function Checklist({ block, context, onChange }: { block: Extract<Block, { type: 'checklist' }>; context: Context; onChange: (b: Block) => void }) {
  const apply = useApply(context);
  const toggle = (id: string) => onChange({ ...block, items: block.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) });
  const save = (as: 'task' | 'list') => {
    const items = block.items.filter((i) => !i.done).map((i) => i.title);
    const all = block.items.map((i) => i.title);
    const ok = apply({ type: 'create', id: `${as}-${block.id}`, draft: as === 'task'
      ? { kind: 'task', title: block.title, description: '', due: null, remindAt: null, category: '', priority: context.priorities[Math.floor(context.priorities.length / 2)].id, subtasks: all }
      : { kind: 'list', title: block.title, items: items.length ? items : all } });
    if (ok) onChange({ ...block, saved: 'approved' });
  };
  return (
    <View>
      <Title>{block.title}</Title>
      {block.items.map((i) => (
        <Row key={i.id} title={i.title}
          right={<IconButton icon={i.done ? 'checkmark-circle' : 'ellipse-outline'} color={i.done ? colors.success : colors.textMuted} label={`${i.done ? 'Uncheck' : 'Check'} ${i.title}`} onPress={() => toggle(i.id)} />} />
      ))}
      {block.saved ? <Text style={[text.label, { color: colors.success, paddingTop: space.sm }]}>Added to your {context.tasks.some((t) => t.id === `task-${block.id}`) ? 'tasks' : 'lists'}</Text> : (
        <View style={{ paddingTop: space.sm }}>
          <Wrap>
            <Chip label="Save as task" onPress={() => save('task')} />
            <Chip label="Save as list" onPress={() => save('list')} />
          </Wrap>
        </View>
      )}
    </View>
  );
}

export function BlockView({ block, context, onChange, onSay, onChoose }: {
  block: Block; context: Context; onChange: (b: Block) => void; onSay: (text: string) => void; onChoose: (action: Action, label: string) => void;
}) {
  const toggle = useToggleTask();
  const reminders = useData('reminders').items;
  switch (block.type) {
    case 'tasks': {
      const tasks = block.ids.map((id) => context.tasks.find((t) => t.id === id)).filter((t): t is Task => !!t);
      if (!tasks.length) return null;
      return (
        <View style={{ gap: space.sm }}>
          <Title>{block.title}</Title>
          {tasks.map((t) => <TaskRow key={t.id} task={t} today={context.today} onToggle={toggle} onOpen={openTask} />)}
        </View>
      );
    }
    case 'events':
      return (
        <View>
          <Title>{block.title}</Title>
          {block.items.map(({ id, date }) => {
            const e = context.events.find((x) => x.id === id);
            return e ? <Row key={`${id}-${date}`} icon="calendar-outline" title={e.title} subtitle={`${formatRelative(date, context.today)} · ${formatTime(e.start)} – ${formatTime(e.end)}`} label={`event: ${e.title}`} onPress={() => openSource('event', id)} /> : null;
          })}
        </View>
      );
    case 'links': {
      const gone = (kind: RefKind, id: string) => kind === 'reminder' && !reminders.some((r) => r.id === id);
      return (
        <View>
          <Title>{block.title}</Title>
          {block.items.filter((i) => !gone(i.kind, i.id)).map((i) => <Row key={`${i.kind}-${i.id}`} icon={ICONS[i.kind]} title={i.title} subtitle={i.hint} label={`${i.kind}: ${i.title}`} onPress={() => openRef(i.kind, i.id)} />)}
        </View>
      );
    }
    case 'groups':
      return (
        <View style={{ gap: space.sm }}>
          {block.groups.map((g) => (
            <View key={g.name}>
              <Text style={text.heading}>{g.name}</Text>
              {g.items.map((item, i) => <Text key={i} style={text.body}>• {item}</Text>)}
            </View>
          ))}
        </View>
      );
    case 'choices':
      return (
        <Wrap>
          {block.options.map((o, i) => <Chip key={i} label={o.label} onPress={() => (o.say ? onSay(o.say) : o.action && onChoose(o.action, o.action.type === 'create' ? describe(o.action.draft, context) : `${o.action.type === 'delete' ? 'Delete ' : ''}${o.label}`))} />)}
        </Wrap>
      );
    case 'upgrade':
      return <UpgradeCard feature={block.feature} />;
    case 'checklist':
      return <Checklist block={block} context={context} onChange={onChange} />;
    case 'action':
      return <ActionCard block={block} context={context} onChange={onChange} />;
    case 'plan':
      return <PlanCard block={block} context={context} onChange={onChange} />;
    default:
      // A block type from a newer version of the app.
      return null;
  }
}
