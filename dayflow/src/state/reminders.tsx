import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useToast } from '@/components/ui/Toast';
import { planReminders, type Due } from '@/logic/reminders';
import { onNotificationTap, showWebAlert, syncSchedule } from '@/services/notifications';
import { useActions, useData, HISTORY_LIMIT } from './data';
import { usePrefs, useSession } from './session';

const DAY = 86_400_000;

export const openSource = (kind: string, id: string) => {
  if (kind === 'task') router.push({ pathname: '/task', params: { id } });
  else if (kind === 'event') router.push({ pathname: '/event', params: { id } });
  else if (kind === 'routine') router.push({ pathname: '/routine/[id]', params: { id } });
  else if (kind === 'reminder') router.push({ pathname: '/reminder', params: { id } });
  else if (kind === 'briefing') router.push({ pathname: '/chat', params: { q: id === 'morning' ? 'morning briefing' : id === 'evening' ? 'evening recap' : 'weekly overview' } });
  else router.push('/notifications');
};

function useSources() {
  const tasks = useData('tasks'), events = useData('events'), routines = useData('routines'), reminders = useData('reminders');
  return useMemo(
    () => ({ tasks: tasks.items, events: events.items, routines: routines.items, reminders: reminders.items, ready: tasks.ready && events.ready && routines.ready && reminders.ready }),
    [tasks, events, routines, reminders],
  );
}

export function useUpcoming(days = 7) {
  const src = useSources();
  const { prefs } = usePrefs();
  return useMemo(() => planReminders(src, prefs.notify, Date.now(), Date.now() + days * DAY), [src, prefs.notify, days]);
}

/** Records reminders as they come due and keeps the phone's scheduled notifications in step. */
export function ReminderEngine() {
  const sources = useSources();
  const history = useData('notifications');
  const { prefs } = usePrefs();
  const src = useMemo(() => ({ ...sources, briefings: prefs.assistant.notify }), [sources, prefs.assistant.notify]);
  const daily = useSession().profile?.dailyReminder ?? false;
  const { save } = useActions();
  const toast = useToast();
  const [tick, setTick] = useState(0);
  const startedAt = useRef(Date.now());
  const written = useRef(new Set<string>());

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 15_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setTick((t) => t + 1));
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  useEffect(() => onNotificationTap(openSource), []);

  useEffect(() => {
    if (!src.ready || !history.ready) return;
    const now = Date.now();
    const known = new Set(history.items.map((n) => n.id));
    const oldest = history.items.length >= HISTORY_LIMIT ? Math.min(...history.items.map((n) => n.at)) : 0;
    const created = new Map([...src.tasks, ...src.events, ...src.routines, ...src.reminders].map((x) => [x.id, x.createdAt]));
    const due: Due[] = planReminders(src, prefs.notify, Math.max(now - 7 * DAY, oldest), now);
    let fresh: Due | null = null;
    for (const d of due) {
      // Nothing from before the item existed.
      if (known.has(d.id) || written.current.has(d.id) || d.at < (created.get(d.sourceId) ?? 0) - 60_000) continue;
      // Briefings aren't back-filled: a missed one is simply stale.
      if (d.kind === 'briefing' && d.at < startedAt.current - 60_000) continue;
      written.current.add(d.id);
      save('notifications', { ...d, title: d.title.slice(0, 200), read: false });
      if (d.at >= startedAt.current - 60_000) {
        fresh = d;
        showWebAlert(d);
      }
    }
    if (fresh) toast(`Reminder: ${fresh.title}`);
  }, [src, history, prefs.notify, save, toast, tick]);

  useEffect(() => {
    if (!src.ready) return;
    // Debounced: typing or bulk edits shouldn't reschedule on every change.
    const t = setTimeout(() => void syncSchedule(planReminders(src, prefs.notify, Date.now() + 1000, Date.now() + 30 * DAY), daily), 1500);
    return () => clearTimeout(t);
  }, [src, prefs.notify, daily, tick]);

  return null;
}
