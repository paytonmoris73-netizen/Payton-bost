import type { Weather } from '../logic/weather';
import type { AssistantPrefs, CalendarEvent, DateKey, Note, PriorityLevel, Project, Reminder, Repeat, Routine, SharedList, Task, TimeKey } from '../types';

/** What the assistant may read: the signed-in user's own data and the lists shared with them. */
export interface Context {
  today: DateKey;
  time: TimeKey;
  uid: string;
  /** Whether this account has DAYFLOW Plus. */
  plus: boolean;
  userName: string;
  tasks: Task[];
  events: CalendarEvent[];
  routines: Routine[];
  notes: Note[];
  reminders: Reminder[];
  projects: Project[];
  lists: SharedList[];
  priorities: PriorityLevel[];
  categories: string[];
  settings: AssistantPrefs;
  /** Last forecast actually received, or null. */
  weather: Weather | null;
}

export type Draft =
  | { kind: 'task'; title: string; description: string; due: DateKey | null; remindAt: TimeKey | null; category: string; priority: string; subtasks: string[] }
  | { kind: 'reminder'; title: string; date: DateKey; time: TimeKey; repeat: Repeat }
  | { kind: 'event'; title: string; date: DateKey; start: TimeKey; end: TimeKey }
  | { kind: 'note'; title: string; body: string }
  | { kind: 'list'; title: string; items: string[] }
  | { kind: 'listItems'; listId: string; title: string; items: string[] }
  | { kind: 'routine'; title: string; steps: string[]; time: TimeKey | null; days: number[] }
  | { kind: 'project'; title: string; tasks: string[] };

export type Target = 'task' | 'event' | 'note' | 'reminder' | 'routine' | 'list' | 'listItem';

export type Action =
  | { type: 'create'; id: string; draft: Draft }
  | { type: 'task'; id: string; patch: Partial<Pick<Task, 'title' | 'due' | 'priority' | 'category' | 'remindAt' | 'done'>> }
  | { type: 'event'; id: string; patch: Partial<Pick<CalendarEvent, 'title' | 'date' | 'start' | 'end'>> }
  | { type: 'delete'; target: Target; id: string; title: string; listId?: string }
  | { type: 'clearDone'; ids: string[] };

export interface Slot {
  id: string;
  title: string;
  date: DateKey;
  start: TimeKey;
  end: TimeKey;
  taskId: string | null;
}

export type ActionState = 'proposed' | 'approved' | 'rejected';
export type RefKind = 'task' | 'note' | 'idea' | 'event' | 'routine' | 'list' | 'project' | 'reminder';

/** Structured results. Saved data is referenced by id, so deleted items simply disappear. */
export type Block =
  | { type: 'tasks'; title: string; ids: string[] }
  | { type: 'events'; title: string; items: { id: string; date: DateKey }[] }
  | { type: 'links'; title: string; items: { kind: RefKind; id: string; title: string; hint: string }[] }
  | { type: 'groups'; title: string; groups: { name: string; items: string[] }[] }
  | { type: 'checklist'; id: string; title: string; items: { id: string; title: string; done: boolean }[]; saved?: ActionState }
  | { type: 'action'; action: Action; label: string; state: ActionState }
  | { type: 'plan'; id: string; date: DateKey; from: TimeKey; to: TimeKey; slots: Slot[]; skipped: string[]; variant: number; focus: string | null; state: ActionState }
  | { type: 'upgrade'; feature: 'scheduling' }
  | { type: 'choices'; options: { label: string; say?: string; action?: Action }[] };

/** A follow-up the assistant needs before it can act. */
export type Awaiting = { need: 'title' | 'date' | 'time' | 'project'; draft: Draft };

export interface Reply {
  text: string;
  blocks: Block[];
  awaiting?: Awaiting | null;
  /** Set when the request wasn't understood; only these may go to an external provider. */
  unsupported?: boolean;
}

/**
 * The seam for a different assistant later (for example a hosted model behind your own server).
 * Anything that sends data off the device must say so in `disclosure`.
 */
export interface AssistantProvider {
  name: string;
  disclosure: string;
  available(): Promise<boolean>;
  respond(message: string, context: Context, awaiting?: Awaiting | null): Promise<Reply>;
}
