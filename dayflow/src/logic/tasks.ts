import type { DateKey, PriorityLevel, Repeat, Task } from '../types';
import { addDays, addMonths } from './dates';
import { DEFAULT_PRIORITIES } from './prefs';

export type TaskFilter = 'all' | 'today' | 'upcoming' | 'important' | 'overdue' | 'done';
export type TaskSort = 'smart' | 'due' | 'priority' | 'created' | 'title';

export const rankOf = (id: string, levels: PriorityLevel[]) => {
  const i = levels.findIndex((l) => l.id === id);
  return i < 0 ? levels.length : i;
};

export const isOverdue = (t: Task, today: DateKey) => !t.done && t.due !== null && t.due < today;

/** Open before done, then soonest due, then priority, then newest. */
export function compareTasks(a: Task, b: Task, sort: TaskSort = 'smart', levels = DEFAULT_PRIORITIES): number {
  if (a.done !== b.done) return a.done ? 1 : -1;
  const due = (a.due ?? '9999').localeCompare(b.due ?? '9999');
  const priority = rankOf(a.priority, levels) - rankOf(b.priority, levels);
  const created = b.createdAt - a.createdAt;
  switch (sort) {
    case 'title':
      return a.title.localeCompare(b.title);
    case 'created':
      return created;
    case 'priority':
      return priority || due || created;
    default:
      return due || priority || created;
  }
}

export interface TaskQuery {
  filter?: TaskFilter;
  query?: string;
  category?: string | null;
  projectId?: string | null;
  sort?: TaskSort;
  levels?: PriorityLevel[];
}

export function filterTasks(tasks: Task[], today: DateKey, q: TaskQuery = {}): Task[] {
  const { filter = 'all', category, projectId, sort = 'smart', levels = DEFAULT_PRIORITIES } = q;
  const text = (q.query ?? '').trim().toLowerCase();
  return tasks
    .filter((t) => {
      if (text && !`${t.title} ${t.category} ${t.description ?? ''} ${t.notes ?? ''}`.toLowerCase().includes(text)) return false;
      if (category && t.category !== category) return false;
      if (projectId && t.projectId !== projectId) return false;
      switch (filter) {
        case 'today':
          return t.due === today;
        case 'upcoming':
          return !t.done && !!t.due && t.due > today;
        case 'important':
          return !t.done && rankOf(t.priority, levels) === 0;
        case 'overdue':
          return isOverdue(t, today);
        case 'done':
          return t.done;
        default:
          return true;
      }
    })
    .sort(filter === 'done' ? (a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0) : (a, b) => compareTasks(a, b, sort, levels));
}

/** "Today's" tasks: due today or overdue, plus anything finished today. */
export function dayProgress(tasks: Task[], today: DateKey, completedToday: (t: Task) => boolean) {
  const relevant = tasks.filter((t) => (!t.done && t.due !== null && t.due <= today) || (t.done && completedToday(t)));
  const done = relevant.filter((t) => t.done).length;
  return { done, total: relevant.length, ratio: relevant.length ? done / relevant.length : 0 };
}

export function nextDue(due: DateKey, repeat: Repeat, today: DateKey): DateKey {
  const step = (d: DateKey, n: number) =>
    repeat === 'daily' ? addDays(d, n) : repeat === 'weekly' ? addDays(d, 7 * n) : repeat === 'monthly' ? addMonths(d, n) : addMonths(d, 12 * n);
  // Count from the original date so a monthly task on the 31st doesn't drift to the 28th; skip missed dates.
  let n = 1;
  while (step(due, n) <= today) n++;
  return step(due, n);
}

export interface Toggle {
  save: Task[];
  remove: string[];
}

/** Completing a repeating task creates the next one, once; reopening takes it back if untouched. */
export function toggleTask(task: Task, all: Task[], now: number, today: DateKey): Toggle {
  const done = !task.done;
  const save: Task[] = [{ ...task, done, completedAt: done ? now : null }];
  const remove: string[] = [];
  const repeat = task.repeat ?? 'none';
  if (repeat !== 'none' && task.due) {
    const seriesId = task.seriesId ?? task.id;
    const due = nextDue(task.due, repeat, today);
    const id = `${seriesId}_${due}`;
    const existing = all.find((t) => t.id === id);
    if (done && !existing) {
      save.push({ ...task, id, seriesId, due, done: false, completedAt: null, createdAt: now, subtasks: task.subtasks?.map((s) => ({ ...s, done: false })) });
    } else if (!done && existing && !existing.done) {
      remove.push(id);
    }
  }
  return { save, remove };
}

export function projectStats(tasks: Task[], projectId: string, today: DateKey) {
  const mine = tasks.filter((t) => t.projectId === projectId);
  const done = mine.filter((t) => t.done).length;
  return { total: mine.length, done, overdue: mine.filter((t) => isOverdue(t, today)).length, ratio: mine.length ? done / mine.length : 0 };
}
