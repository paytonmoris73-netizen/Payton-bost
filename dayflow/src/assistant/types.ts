import type { CalendarEvent, DateKey, Note, PriorityLevel, Routine, Task } from '../types';

export interface Context {
  today: DateKey;
  time: string;
  tasks: Task[];
  events: CalendarEvent[];
  routines: Routine[];
  notes: Note[];
  priorities: PriorityLevel[];
  categories: string[];
}

/** A change the assistant suggests. Nothing happens until the user taps Apply. */
export type Proposal =
  | { type: 'update'; task: Task; why: string }
  | { type: 'create'; title: string; due: DateKey | null; subtasks: string[]; why: string };

export interface Reply {
  text: string;
  proposals: Proposal[];
}

/**
 * The seam for a different assistant later (for example a hosted model behind your own server).
 * Anything that sends data off the device must say so in `disclosure`.
 */
export interface AssistantProvider {
  name: string;
  disclosure: string;
  respond(message: string, context: Context): Promise<Reply>;
}
