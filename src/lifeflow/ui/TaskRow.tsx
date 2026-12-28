import { memo } from "react";
import { feedback } from "../lib/feedback";
import { actions } from "../data/store";
import type { Task } from "../data/types";
import { formatDate } from "../lib/dates";
import { CATEGORY_LABEL, PRIORITY_LABEL } from "../lib/labels";
import { isOverdue } from "../lib/taskLogic";
import { Icon } from "./Icon";

export const TaskRow = memo(function TaskRow({ task, today, onOpen }: { task: Task; today: string; onOpen: (t: Task) => void }) {
  const overdue = isOverdue(task, today);
  return (
    <li className="task-row" data-done={task.done} data-cat={task.category}>
      <button
        className="task-check"
        aria-pressed={task.done}
        aria-label={`${task.done ? "Mark not done" : "Mark done"}: ${task.title}`}
        onClick={() => { if (!task.done) feedback("success"); actions.toggleTask(task.id); }}
      >
        <span><Icon name="check" width={14} height={14} strokeWidth={3} /></span>
      </button>
      <button className="task-body" onClick={() => onOpen(task)} aria-label={`Edit task: ${task.title}`}>
        <div className="task-title">{task.title}</div>
        <div className="task-meta">
          <span className="dot" aria-hidden="true" />
          <span>{CATEGORY_LABEL[task.category]}</span>
          {!task.done && <span className={`prio prio--${task.priority}`}>{PRIORITY_LABEL[task.priority]}</span>}
          {task.dueDate && (
            <span className={overdue ? "overdue" : undefined}>
              {overdue ? "Overdue · " : "Due "}
              {task.dueDate === today ? "today" : formatDate(task.dueDate, { month: "short", day: "numeric" })}
            </span>
          )}
          {task.repeat !== "none" && <span title={`Repeats ${task.repeat}`}><Icon name="repeat" width={14} height={14} aria-label={`Repeats ${task.repeat}`} role="img" /></span>}
          {task.demo && <span className="chip chip--demo">Demo</span>}
        </div>
      </button>
      <Icon name="star" className="prio-star" data-p={task.priority} aria-hidden="true" />
    </li>
  );
});
