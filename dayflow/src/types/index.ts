import type { AccentName } from '@/theme/tokens';

/** Dates are local "YYYY-MM-DD" and times "HH:mm": a 3pm class stays 3pm in any time zone. */
export type DateKey = string;
export type TimeKey = string;

export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type Priority = 'low' | 'medium' | 'high';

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
  doneOn: DateKey[];
  createdAt: number;
}

export interface Profile {
  name: string;
  email: string;
  focus: string[];
  onboarded: boolean;
  accent: AccentName;
  dailyReminder: boolean;
  createdAt: number;
}

export interface Collections {
  events: CalendarEvent;
  tasks: Task;
  notes: Note;
  routines: Routine;
}
export type CollectionName = keyof Collections;
