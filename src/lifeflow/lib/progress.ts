import type { Goal, Habit, Task } from "../data/types";
import { addDays, startOfWeek, weekday } from "./dates";

/** Goal progress from milestones if present, otherwise from linked tasks; null if nothing to measure. */
export function goalProgress(goal: Goal, tasks: Task[]): { done: number; total: number; pct: number } | null {
  let done = 0, total = 0;
  if (goal.milestones.length > 0) {
    total = goal.milestones.length;
    done = goal.milestones.filter((m) => m.done).length;
  } else {
    const linked = tasks.filter((t) => goal.taskIds.includes(t.id));
    total = linked.length;
    done = linked.filter((t) => t.done).length;
  }
  return total === 0 ? null : { done, total, pct: done / total };
}

/** Scheduled days of the current week up to and including today, and how many were completed. */
export function habitWeek(habit: Habit, today: string, weekStartsOn: 0 | 1) {
  const start = startOfWeek(today, weekStartsOn);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((date) => ({
    date,
    scheduled: habit.days.includes(weekday(date)),
    done: habit.completions.includes(date),
    future: date > today,
  }));
  const due = days.filter((d) => d.scheduled && !d.future);
  return { days, due: due.length, done: due.filter((d) => d.done).length };
}
