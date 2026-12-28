import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EventRow, TaskRow } from '@/components/rows';
import { Card, Empty, Icon, IconButton, Loading, Screen, Section, Touch, text, type IconName } from '@/components/ui';
import { Logo, Ring } from '@/components/ui/art';
import { formatLong, formatRelative, greeting, nowTime, toKey } from '@/logic/dates';
import { sortNotes } from '@/logic/notes';
import { eventsOn, nextEvent } from '@/logic/recurrence';
import { compareTasks, dayProgress, isOverdue } from '@/logic/tasks';
import { useActions, useData, useSync } from '@/state/data';
import { useAccent, useSession } from '@/state/session';
import { colors, radius, space, type } from '@/theme/tokens';
import type { Task } from '@/types';
import { useNow } from '@/state/useNow';

const ACTIONS: { label: string; icon: IconName; go: () => void }[] = [
  { label: 'Add Task', icon: 'checkbox-outline', go: () => router.push('/task') },
  { label: 'Add Event', icon: 'calendar-outline', go: () => router.push('/event') },
  { label: 'New Note', icon: 'create-outline', go: () => router.push('/note/new') },
  { label: 'Ask AI', icon: 'sparkles-outline', go: () => router.push('/ai') },
];

export default function Home() {
  const { profile } = useSession();
  const accent = useAccent();
  const now = useNow();
  const today = toKey(now);
  const { items: events, ready: eventsReady } = useData('events');
  const { items: tasks, ready: tasksReady } = useData('tasks');
  const { items: notes } = useData('notes');
  const { items: routines } = useData('routines');
  const { save } = useActions();
  const { offline, pending } = useSync();

  const todays = useMemo(() => eventsOn(events, today), [events, today]);
  const upcoming = useMemo(() => nextEvent(events, today, nowTime(now)), [events, today, now]);
  const progress = useMemo(() => dayProgress(tasks, today, (t) => !!t.completedAt && toKey(new Date(t.completedAt)) === today), [tasks, today]);
  const priorities = useMemo(
    () => tasks.filter((t) => !t.done && ((t.due !== null && t.due <= today) || t.priority === 'high')).sort(compareTasks).slice(0, 3),
    [tasks, today],
  );
  const overdue = tasks.filter((t) => isOverdue(t, today)).length;
  const latest = sortNotes(notes).slice(0, 2);
  const routineDone = routines.filter((r) => r.doneOn.includes(today)).length;
  const first = profile?.name.split(' ')[0];

  const toggle = useCallback((t: Task) => save('tasks', { ...t, done: !t.done, completedAt: t.done ? null : Date.now() }), [save]);
  const open = useCallback((t: Task) => router.push({ pathname: '/task', params: { id: t.id } }), []);

  return (
    <Screen>
      <View style={s.top}>
        <Logo size={26} />
        <Text style={s.brand}>DAYFLOW</Text>
        <IconButton icon="notifications-outline" label="Notifications" badge={overdue > 0} onPress={() => router.push('/notifications')} />
        <Touch onPress={() => router.push('/profile')} accessibilityLabel="Profile and settings" style={[s.avatar, { backgroundColor: accent.soft, borderColor: accent.solid }]}>
          <Text style={[type.heading, { color: colors.text }]}>{(first?.[0] ?? profile?.email[0] ?? '?').toUpperCase()}</Text>
        </Touch>
      </View>

      <View>
        <Text style={text.caption}>{formatLong(today)}</Text>
        <Text style={s.greeting} accessibilityRole="header">{greeting(now.getHours())}{first ? `,\n${first}.` : '.'}</Text>
      </View>
      {offline && (
        <Text style={[text.caption, { color: colors.warning }]}>Offline · {pending ? `${pending} change${pending > 1 ? 's' : ''} will sync when you reconnect` : 'showing saved data'}</Text>
      )}

      <Card>
        <View style={s.row}>
          <Ring ratio={progress.ratio} />
          <View style={{ flex: 1 }}>
            <Text style={text.heading}>Your day</Text>
            <Text style={text.label}>{progress.total ? `${progress.done} of ${progress.total} tasks done` : 'Nothing due today'}</Text>
            <Text style={text.caption}>{todays.length} event{todays.length === 1 ? '' : 's'}{overdue ? ` · ${overdue} overdue` : ''}</Text>
          </View>
        </View>
      </Card>

      <View style={s.actions}>
        {ACTIONS.map((a) => (
          <View key={a.label} style={{ flex: 1 }}>
            <Touch onPress={a.go} accessibilityLabel={a.label} style={s.action}>
              <Icon name={a.icon} size={22} color={accent.text} />
              <Text style={[type.caption, { color: colors.textSoft }]} numberOfLines={1}>{a.label}</Text>
            </Touch>
          </View>
        ))}
      </View>

      <View style={[s.briefing, { borderLeftColor: accent.solid }]}>
        <View style={s.row}>
          <Icon name="sparkles" size={16} color={accent.text} />
          <Text style={[text.heading, { flex: 1 }]}>Daily briefing</Text>
          <Text style={s.sample}>SAMPLE</Text>
        </View>
        <Text style={text.body}>“You have a focused morning ahead. Start with your most important task, then leave a buffer before the afternoon.”</Text>
        <Text style={text.caption}>Example text, not generated by AI. Personal briefings arrive with the AI milestone.</Text>
      </View>

      <Section title="Priorities" action="All tasks" onAction={() => router.push('/tasks')} />
      {!tasksReady ? <Loading /> : priorities.length ? (
        <View>{priorities.map((t) => <TaskRow key={t.id} task={t} today={today} onToggle={toggle} onOpen={open} />)}</View>
      ) : (
        <Empty icon="checkmark-circle-outline" title="You’re clear" hint="Tasks due today or marked high priority appear here." />
      )}

      <Section title="Up next" action="Calendar" onAction={() => router.push('/calendar')} />
      {!eventsReady ? <Loading /> : upcoming ? (
        <EventRow event={upcoming.event} when={formatRelative(upcoming.date, today)} onPress={() => router.push({ pathname: '/event', params: { id: upcoming.event.id, date: upcoming.date } })} />
      ) : (
        <Empty icon="calendar-outline" title="No upcoming events" />
      )}

      <View style={s.pair}>
        <Card style={s.half} onPress={() => router.push('/weather')} label="Weather preview">
          <View style={s.row}><Icon name="sunny" size={22} color={colors.warning} /><Text style={s.temp}>72°</Text></View>
          <Text style={text.label}>Sunny</Text>
          <Text style={s.sample}>SAMPLE DATA</Text>
        </Card>
        <Card style={s.half} onPress={() => router.push('/routines')} label="Routines">
          <Text style={text.heading}>Routines</Text>
          <Text style={[s.temp, { color: accent.text }]}>{routines.length ? `${routineDone}/${routines.length}` : '—'}</Text>
          <Text style={text.caption}>{routines.length ? 'done today' : 'Add your first habit'}</Text>
        </Card>
      </View>

      <Section title="Quick notes" action="All notes" onAction={() => router.push('/notes')} />
      {latest.length ? latest.map((n) => (
        <Card key={n.id} onPress={() => router.push({ pathname: '/note/[id]', params: { id: n.id } })}>
          <Text style={text.heading} numberOfLines={1}>{n.title || 'Untitled'}</Text>
          {!!n.body && <Text style={text.caption} numberOfLines={2}>{n.body}</Text>}
        </Card>
      )) : <Empty icon="document-text-outline" title="No notes yet" />}

      <Card onPress={() => router.push('/insights')} style={s.row} label="Insights">
        <Icon name="stats-chart-outline" color={accent.text} />
        <Text style={[text.heading, { flex: 1 }]}>Insights</Text>
        <Icon name="chevron-forward" size={16} color={colors.textMuted} />
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  brand: { ...type.brand, color: colors.text, flex: 1 },
  avatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  greeting: { ...type.display, color: colors.text, marginTop: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { alignItems: 'center', gap: 6, paddingVertical: space.md, borderRadius: radius.md, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border },
  briefing: { borderLeftWidth: 3, paddingLeft: space.lg, paddingVertical: space.sm, gap: space.sm },
  sample: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: colors.warning },
  pair: { flexDirection: 'row', gap: space.md },
  half: { flex: 1, minHeight: 112 },
  temp: { fontSize: 26, fontWeight: '700', color: colors.text },
});
