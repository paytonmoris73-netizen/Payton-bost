import { useEffect, useMemo, useState } from 'react';
import type { Context } from '@/assistant/types';
import { nowTime, toKey } from '@/logic/dates';
import type { Weather } from '@/logic/weather';
import { cachedWeather, weatherEnabled } from '@/services/weather';
import { useData } from './data';
import { usePlan, usePrefs, useSession } from './session';
import { useNow } from './useNow';

/** Everything here is data this signed-in user can already see; lists are only those shared with them. */
export function useAssistantContext(): { context: Context; ready: boolean } {
  const now = useNow();
  const { prefs } = usePrefs();
  const { user, profile } = useSession();
  const uid = user!.uid;
  const { plus } = usePlan();
  const tasks = useData('tasks'), events = useData('events'), routines = useData('routines'), notes = useData('notes');
  const reminders = useData('reminders'), projects = useData('projects'), lists = useData('lists');
  const [weather, setWeather] = useState<Weather | null>(null);
  // Only what was already fetched; asking the assistant never calls the weather service.
  useEffect(() => { if (weatherEnabled) void cachedWeather(uid).then(setWeather); }, [uid, now]);

  const context = useMemo<Context>(
    () => ({
      today: toKey(now), time: nowTime(now), uid, userName: profile?.name ?? '', plus,
      tasks: tasks.items, events: events.items, routines: routines.items, notes: notes.items, reminders: reminders.items, projects: projects.items, lists: lists.items,
      priorities: prefs.priorities, categories: prefs.categories, settings: prefs.assistant, weather,
    }),
    [now, uid, plus, profile?.name, tasks.items, events.items, routines.items, notes.items, reminders.items, projects.items, lists.items, prefs, weather],
  );
  const ready = [tasks, events, routines, notes, reminders, projects, lists].every((s) => s.ready);
  return { context, ready };
}
