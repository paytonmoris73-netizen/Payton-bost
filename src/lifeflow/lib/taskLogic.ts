import type { Task } from "../data/types";
import { PRIORITY_RANK } from "./labels";

export const isOverdue = (t: Task, today: string) => !t.done && t.dueDate !== null && t.dueDate < today;

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      b.createdAt.localeCompare(a.createdAt),
  );
}
