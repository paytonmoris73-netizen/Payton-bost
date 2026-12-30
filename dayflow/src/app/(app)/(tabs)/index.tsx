import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EventRow, TaskRow } from '@/components/rows';
import { Button, Empty, Icon, IconButton, Loading, Progress, Row, Screen, Section, Touch, text, type IconName } from '@/components/ui';
import { Logo, Ring } from '@/components/ui/art';
import { addDays, formatLong, formatRelative, formatTime, greeting, nowTime, toKey } from '@/logic/dates';
import { weekSummary } from '@/logic/insights';
import { sortNotes } from '@/logic/notes';
import { eventsOn, nextEvent } from '@/logic/recurrence';
import { doneSteps, isActive, scheduledOn, stepsOf } from '@/logic/routines';
import { compareTasks, dayProgress, isOverdue, rankOf } from '@/logic/tasks';
import { ago, condition } from '@/logic/weather';
import { watchMyInvites } from '@/services/lists';
import { briefing } from '@/assistant/briefing';
import { weatherEnabled } from '@/services/weather';
import { AdSlot } from '@/components/plans/AdSlot';
import { useAssistantContext } from '@/state/useAssistantContext';
import { useData } from '@/state/data';
import { openSource, useUpcoming } from '@/state/reminders';
import { useAccent, usePrefs, useSession } from '@/state/session';
import { useNow } from '@/state/useNow';
import { useToggleTask } from '@/state/useToggleTask';
import { useWeather } from '@/state/useWeather';
import { colors, radius, space, type } from '@/theme/tokens';
import type { Task, WidgetId } from '@/types';

const EXPLORE: [string, IconName, () => void][] = [
  ['Lists', 'list-outline', () => router.push('/lists')],
  ['Projects', 'folder-open-outline', () => router.push('/projects')],
  ['Routines', 'repeat-outline', () => router.push('/routines')],
  ['Reminders', 'alarm-outline', () => router.push('/reminders')],
  ['Insights', 'stats-chart-outline', () => router.push('/insights')],
  ['Weather', 'partly-sunny-outline', () => router.push('/weather')],
];

export default function Home() {
  const { profile } = useSession();
  const { prefs } = usePrefs();
  const accent = useAccent();
  const now = useNow();
  const today = toKey(now);
  const { items: events, ready: eventsReady } = useData('events');
  const { items: tasks, ready: tasksReady } = useData('tasks');
  const { items: notes } = useData('notes');
  const { items: routines } = useData('routines');
  const { items: notices } = useData('notifications');
  const upcoming = useUpcoming(1);
  const toggle = useToggleTask();

  const todays = useMemo(() => eventsOn(events, today), [events, today]);
  const next = useMemo(() => nextEvent(events, today, nowTime(now)), [events, today, now]);
  const progress = useMemo(() => dayProgress(tasks, today, (t) => !!t.completedAt && toKey(new Date(t.completedAt)) === today), [tasks, today]);
  const priorities = useMemo(
    () => tasks.filter((t) => !t.done && ((t.due !== null && t.due <= today) || rankOf(t.priority, prefs.priorities) === 0)).sort((a, b) => compareTasks(a, b, 'smart', prefs.priorities)).slice(0, prefs.compact ? 2 : 4),
    [tasks, today, prefs],
  );
  const overdue = tasks.filter((t) => isOverdue(t, today)).length;
  const latest = sortNotes(notes).slice(0, prefs.compact ? 1 : 2);
  const todayRoutines = routines.filter((r) => isActive(r) && scheduledOn(r, today));
  const week = weekSummary(tasks, routines, events, today);
  const [invited, setInvited] = useState(false);
  useEffect(() => watchMyInvites((i) => setInvited(i.length > 0)), []);
  const unread = invited || notices.some((n) => !n.read);
  const first = profile?.name.split(' ')[0];
  const open = useCallback((t: Task) => router.push({ pathname: '/task', params: { id: t.id } }), []);

  const { context: assistantContext } = useAssistantContext();

  const widgets: Record<WidgetId, () => ReactNode> = {
    progress: () => (
      <View style={s.row}>
        <Ring ratio={progress.ratio} />
        <View style={{ flex: 1 }}>
          <Text style={text.heading}>Your day</Text>
          <Text style={text.label}>{progress.total ? `${progress.done} of ${progress.total} tasks done` : 'Nothing due today'}</Text>
          <Text style={text.caption}>{todays.length} event{todays.length === 1 ? '' : 's'}{overdue ? ` · ${overdue} overdue` : ''}</Text>
        </View>
      </View>
    ),
    capture: () => <Button title="Quick Capture" icon="add" variant="glass" onPress={() => router.push('/capture')} />,
    schedule: () => (
      <>
        <Section title="Up next" action="Calendar" onAction={() => router.push('/calendar')} />
        {!eventsReady ? <Loading /> : next ? (
          <EventRow event={next.event} when={formatRelative(next.date, today)} onPress={() => router.push({ pathname: '/event', params: { id: next.event.id, date: next.date } })} />
        ) : <Empty icon="calendar-outline" title="No upcoming events" />}
      </>
    ),
    reminders: () => {
      // Today and tomorrow only; the rest lives in Notifications.
      const soon = upcoming.filter((d) => toKey(new Date(d.at)) <= addDays(today, 1)).slice(0, 3);
      return (
        <>
          <Section title="Reminders" action="All" onAction={() => router.push('/notifications')} />
          {soon.length ? soon.map((d) => (
            <Row key={d.id} icon="alarm-outline" title={d.title} subtitle={`${formatRelative(toKey(new Date(d.at)), today)}, ${formatTime(nowTime(new Date(d.at)))}`} onPress={() => openSource(d.kind, d.sourceId)} />
          )) : <Text style={text.caption}>No reminders in the next day.</Text>}
        </>
      );
    },
    priorities: () => (
      <>
        <Section title="Priorities" action="All tasks" onAction={() => router.push('/tasks')} />
        {!tasksReady ? <Loading /> : priorities.length
          ? <View>{priorities.map((t) => <TaskRow key={t.id} task={t} today={today} onToggle={toggle} onOpen={open} />)}</View>
          : <Empty icon="checkmark-circle-outline" title="You’re clear" hint="Tasks due today or top priority appear here." />}
      </>
    ),
    routines: () => (
      <>
        <Section title="Routines" action="All" onAction={() => router.push('/routines')} />
        {todayRoutines.length ? todayRoutines.slice(0, prefs.compact ? 2 : 3).map((r) => {
          const done = doneSteps(r, today).length, total = stepsOf(r).length;
          return (
            <View key={r.id} style={{ gap: 6 }}>
              <Row title={r.title} subtitle={`${done} of ${total}`} onPress={() => router.push({ pathname: '/routine/[id]', params: { id: r.id } })} />
              <Progress ratio={done / total} label={`${r.title} progress`} />
            </View>
          );
        }) : <Text style={text.caption}>{routines.length ? 'Nothing scheduled today.' : 'Create a routine to see progress here.'}</Text>}
      </>
    ),
    weather: () => <WeatherWidget />,
    notes: () => (
      <>
        <Section title="Recent notes" action="All notes" onAction={() => router.push('/notes')} />
        {latest.length ? latest.map((n) => (
          <Row key={n.id} title={n.title || 'Untitled'} subtitle={n.body} onPress={() => router.push({ pathname: '/note/[id]', params: { id: n.id } })} />
        )) : <Empty icon="document-text-outline" title="No notes yet" />}
      </>
    ),
    week: () => (
      <>
        <Section title="Your week" action="Insights" onAction={() => router.push('/insights')} />
        <Text style={text.label}>
          {week.done} task{week.done === 1 ? '' : 's'} done · {week.events} event{week.events === 1 ? '' : 's'}
          {week.routineScheduled ? ` · routines ${week.routineDone}/${week.routineScheduled}` : ''}
        </Text>
      </>
    ),
    briefing: () => (
      <View style={[s.briefing, { borderLeftColor: accent.solid }]}>
        <Text style={text.heading}>Daily briefing</Text>
        <Text style={text.body}>{tasksReady && eventsReady ? briefing(assistantContext) : 'Loading your day…'}</Text>
        <Text style={text.caption}>Built on your device from your tasks and calendar.</Text>
      </View>
    ),
  };

  return (
    <Screen style={{ gap: prefs.compact ? space.sm : space.lg, paddingBottom: 96 }}>
      <View style={s.top}>
        <Logo size={26} />
        <Text style={s.brand}>DAYFLOW</Text>
        <IconButton icon="search-outline" label="Search" onPress={() => router.push('/search')} />
        <IconButton icon="notifications-outline" label="Notifications" badge={unread} onPress={() => router.push('/notifications')} />
        <Touch onPress={() => router.push('/profile')} accessibilityLabel="Profile and settings" style={[s.avatar, { backgroundColor: accent.soft }]}>
          <Text style={[type.heading, { color: colors.text }]}>{(first?.[0] ?? profile?.email[0] ?? '?').toUpperCase()}</Text>
        </Touch>
      </View>
      <View>
        <Text style={text.caption}>{formatLong(today)}</Text>
        <Text style={s.greeting} accessibilityRole="header">{greeting(now.getHours())}{first ? `, ${first}.` : '.'}</Text>
      </View>

      {prefs.widgets.filter((w) => w.visible && (w.id !== 'weather' || weatherEnabled)).map((w) => <View key={w.id} style={{ gap: space.sm }} testID={`widget-${w.id}`}>{widgets[w.id]()}</View>)}

      <AdSlot />

      <Section title="Everything" action="Customize" onAction={() => router.push('/customize')} />
      <View style={s.explore}>
        {EXPLORE.filter(([label]) => label !== 'Weather' || weatherEnabled).map(([label, icon, go]) => (
          <View key={label} style={{ width: '33.33%', padding: 4 }}>
            <Touch onPress={go} accessibilityLabel={label} style={s.tile}>
              <Icon name={icon} size={22} color={accent.text} />
              <Text style={[type.caption, { color: colors.textSoft }]}>{label}</Text>
            </Touch>
          </View>
        ))}
      </View>
    </Screen>
  );
}

function WeatherWidget() {
  const { prefs } = usePrefs();
  const { weather, error } = useWeather();
  const go = () => router.push('/weather');
  if (!prefs.place) return <Row icon="location-outline" title="Set up weather" subtitle="Choose a location" onPress={go} />;
  if (!weather) return <Row icon="cloud-offline-outline" title="Weather unavailable" subtitle={error ?? 'Loading…'} onPress={go} />;
  const c = condition(weather.current.code, weather.current.isDay);
  return (
    <Row
      icon={c.icon as IconName}
      label="Weather"
      title={`${Math.round(weather.current.temp)}° ${c.label}`}
      subtitle={`${weather.place} · updated ${ago(weather.fetchedAt, Date.now())}`}
      onPress={go}
    />
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  brand: { ...type.brand, color: colors.text, flex: 1 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  greeting: { ...type.title, color: colors.text, marginTop: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  briefing: { borderLeftWidth: 2, paddingLeft: space.md, gap: space.xs },
  explore: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  tile: { alignItems: 'center', gap: 6, paddingVertical: space.md, borderRadius: radius.md, backgroundColor: colors.glass },
});
