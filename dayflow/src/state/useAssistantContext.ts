import { useMemo } from 'react';
import type { Context } from '@/assistant/types';
import { nowTime, toKey } from '@/logic/dates';
import { useData } from './data';
import { usePrefs } from './session';
import { useNow } from './useNow';

export function useAssistantContext(): Context {
  const now = useNow();
  const { prefs } = usePrefs();
  const tasks = useData('tasks').items, events = useData('events').items, routines = useData('routines').items, notes = useData('notes').items;
  return useMemo(
    () => ({ today: toKey(now), time: nowTime(now), tasks, events, routines, notes, priorities: prefs.priorities, categories: prefs.categories }),
    [now, tasks, events, routines, notes, prefs.priorities, prefs.categories],
  );
}
