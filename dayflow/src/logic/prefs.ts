import type { Prefs, PriorityLevel, Profile, WidgetId } from '../types';

export const DEFAULT_PRIORITIES: PriorityLevel[] = [
  { id: 'high', name: 'High', color: '#FF6B72' },
  { id: 'medium', name: 'Medium', color: '#FFC65C' },
  { id: 'low', name: 'Low', color: '#878DA3' },
];

export const WIDGETS: Record<WidgetId, string> = {
  progress: 'Task progress',
  capture: 'Quick Capture',
  schedule: 'Upcoming schedule',
  reminders: 'Important reminders',
  priorities: 'Priorities',
  routines: 'Routines',
  weather: 'Weather',
  notes: 'Recent notes',
  week: 'Weekly summary',
  briefing: 'Daily briefing',
};

export const DEFAULT_PREFS: Prefs = {
  categories: ['School', 'Work', 'Personal'],
  priorities: DEFAULT_PRIORITIES,
  widgets: (Object.keys(WIDGETS) as WidgetId[]).map((id) => ({ id, visible: true })),
  compact: false,
  haptics: true,
  analytics: false,
  notify: { tasks: true, events: true, routines: true, reminders: true },
  place: null,
  unit: 'celsius',
  assistant: {
    dayStart: '08:00',
    dayEnd: '21:00',
    saveHistory: true,
    spokenReplies: false,
    external: false,
    sections: ['calendar', 'upcoming', 'tasks', 'reminders', 'routines', 'weather', 'priorities'],
    notify: { morning: { on: false, time: '07:30' }, evening: { on: false, time: '20:00' }, weekly: { on: false, time: '18:00' } },
  },
};

/** Fills gaps in stored preferences, including widgets added after they were saved. */
export function prefsOf(profile: Profile | null | undefined): Prefs {
  const p = profile?.prefs ?? {};
  const saved = (p.widgets ?? []).filter((w) => w.id in WIDGETS);
  return {
    ...DEFAULT_PREFS,
    ...p,
    priorities: p.priorities?.length ? p.priorities : DEFAULT_PRIORITIES,
    widgets: [...saved, ...DEFAULT_PREFS.widgets.filter((w) => !saved.some((s) => s.id === w.id))],
    notify: { ...DEFAULT_PREFS.notify, ...p.notify },
    assistant: { ...DEFAULT_PREFS.assistant, ...p.assistant, notify: { ...DEFAULT_PREFS.assistant.notify, ...p.assistant?.notify } },
  };
}
