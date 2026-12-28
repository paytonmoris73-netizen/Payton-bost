import type { DateKey, Priority, Task } from '../types';

export type TaskFilter = 'all' | 'today' | 'important' | 'overdue' | 'done';

const rank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export const isOverdue = (t: Task, today: DateKey) => !t.done && t.due !== null && t.due < today;

/** Open before done, then soonest due, then priority, then newest. */
export function compareTasks(a: Task, b: Task): number {
  if (a.done !== b.done) return a.done ? 1 : -1;
  const due = (a.due ?? '9999').localeCompare(b.due ?? '9999');
  return due || rank[a.priority] - rank[b.priority] || b.createdAt - a.createdAt;
}

export function filterTasks(tasks: Task[], filter: TaskFilter, query: string, category: string | null, today: DateKey): Task[] {
  const q = query.trim().toLowerCase();
  return tasks
    .filter((t) => {
      if (q && !`${t.title} ${t.category}`.toLowerCase().includes(q)) return false;
      if (category && t.category !== category) return false;
      switch (filter) {
        case 'today':
          return t.due === today;
        case 'important':
          return !t.done && t.priority === 'high';
        case 'overdue':
          return isOverdue(t, today);
        case 'done':
          return t.done;
        default:
          return true;
      }
    })
    .sort(compareTasks);
}

/** "Today's" tasks: due today or overdue, plus anything finished today. */
export function dayProgress(tasks: Task[], today: DateKey, completedToday: (t: Task) => boolean) {
  const relevant = tasks.filter((t) => (!t.done && t.due !== null && t.due <= today) || (t.done && completedToday(t)));
  const done = relevant.filter((t) => t.done).length;
  return { done, total: relevant.length, ratio: relevant.length ? done / relevant.length : 0 };
}
