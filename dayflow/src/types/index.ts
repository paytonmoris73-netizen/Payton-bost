import type { Block, Awaiting } from '@/assistant/types';
import type { AccentName } from '@/theme/tokens';

/** Dates are local "YYYY-MM-DD" and times "HH:mm": a 3pm class stays 3pm in any time zone. */
export type DateKey = string;
export type TimeKey = string;

export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
/** Id of a priority level; see Prefs.priorities. */
export type Priority = string;

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: DateKey;
  start: TimeKey;
  end: TimeKey;
  repeat: Repeat;
  until: DateKey | null;
  skipped: DateKey[];
  color: string;
  createdAt: number;
  /** Minutes before the start; null or absent = no reminder. */
  reminder?: number | null;
}

export interface Step {
  id: string;
  title: string;
  done?: boolean;
  minutes?: number | null;
}

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  due: DateKey | null;
  category: string;
  done: boolean;
  completedAt: number | null;
  createdAt: number;
  // Added later; older documents don't have these.
  description?: string;
  notes?: string;
  projectId?: string | null;
  subtasks?: Step[];
  repeat?: Repeat;
  /** Time of day on the due date. */
  remindAt?: TimeKey | null;
  /** First task of a repeating chain, so each next copy has a predictable id. */
  seriesId?: string | null;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  folder: string;
  pinned: boolean;
  updatedAt: number;
  createdAt: number;
}

export interface Routine {
  id: string;
  title: string;
  /** Days on which the whole routine was finished. */
  doneOn: DateKey[];
  createdAt: number;
  // Added later.
  steps?: Step[];
  /** 0 = Sunday. Empty or absent = every day. */
  days?: number[];
  time?: TimeKey | null;
  duration?: number | null;
  remind?: boolean;
  status?: 'active' | 'paused' | 'archived';
  /** Completion history: day -> ids of finished steps. */
  log?: Record<DateKey, string[]>;
}

export interface Reminder {
  id: string;
  title: string;
  date: DateKey;
  time: TimeKey;
  repeat: Repeat;
  done: boolean;
  createdAt: number;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  due: DateKey | null;
  createdAt: number;
}

/** A delivered reminder or app message. */
export interface Notice {
  id: string;
  kind: 'task' | 'event' | 'routine' | 'reminder' | 'sync' | 'briefing';
  sourceId: string;
  title: string;
  body: string;
  at: number;
  read: boolean;
}

export interface PriorityLevel {
  id: string;
  name: string;
  color: string;
}

export type WidgetId = 'progress' | 'capture' | 'schedule' | 'reminders' | 'priorities' | 'routines' | 'weather' | 'notes' | 'week' | 'briefing';

export interface WeatherPlace {
  name: string;
  latitude: number;
  longitude: number;
  /** Follows the device's position. */
  auto: boolean;
}

export interface Prefs {
  categories: string[];
  /** Ordered most important first. */
  priorities: PriorityLevel[];
  widgets: { id: WidgetId; visible: boolean }[];
  compact: boolean;
  haptics: boolean;
  /** Opt-in usage counts. Off unless the person turns it on. */
  analytics: boolean;
  notify: { tasks: boolean; events: boolean; routines: boolean; reminders: boolean };
  place: WeatherPlace | null;
  unit: 'celsius' | 'fahrenheit';
  assistant: AssistantPrefs;
}

export type BriefingKind = 'morning' | 'evening' | 'weekly';
export type BriefingSection = 'calendar' | 'upcoming' | 'tasks' | 'reminders' | 'routines' | 'weather' | 'priorities';

export interface AssistantPrefs {
  /** Hours the schedule builder may use. */
  dayStart: TimeKey;
  dayEnd: TimeKey;
  /** Off = conversations are kept only until the app closes. */
  saveHistory: boolean;
  spokenReplies: boolean;
  /** Only meaningful when the developer has configured an external provider. */
  external: boolean;
  sections: BriefingSection[];
  /** Weekly is sent on Sunday. */
  notify: Record<BriefingKind, { on: boolean; time: TimeKey }>;
}

export interface Profile {
  name: string;
  email: string;
  focus: string[];
  onboarded: boolean;
  accent: AccentName;
  dailyReminder: boolean;
  createdAt: number;
  prefs?: Partial<Prefs>;
}

/** Private collections under users/{uid}. */
export interface Collections {
  events: CalendarEvent;
  tasks: Task;
  notes: Note;
  routines: Routine;
  reminders: Reminder;
  projects: Project;
  notifications: Notice;
  chats: Chat;
}
export type CollectionName = keyof Collections;

export type Role = 'editor' | 'viewer';

export interface ListItem {
  title: string;
  done: boolean;
  createdAt: number;
  by: string;
}

/** lists/{id}: private to the owner until they invite someone. */
export interface SharedList {
  id: string;
  title: string;
  ownerId: string;
  members: string[];
  roles: Record<string, Role>;
  names: Record<string, string>;
  items: Record<string, ListItem>;
  createdAt: number;
}

export interface Invite {
  id: string;
  listId: string;
  listTitle: string;
  fromId: string;
  fromName: string;
  to: string;
  role: Role;
  createdAt: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: number;
  blocks?: Block[];
  /** A question the assistant is waiting for an answer to. */
  awaiting?: Awaiting | null;
}

/** users/{uid}/chats/{id}: one conversation with the assistant. */
export interface Chat {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}
