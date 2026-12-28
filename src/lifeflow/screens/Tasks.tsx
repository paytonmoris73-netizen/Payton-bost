import { useMemo, useState } from "react";
import { useData } from "../data/store";
import { CATEGORIES, PRIORITIES, type Category, type Priority } from "../data/types";
import { addDays } from "../lib/dates";
import { CATEGORY_LABEL, PRIORITY_LABEL } from "../lib/labels";
import { isOverdue, sortTasks } from "../lib/taskLogic";
import { useNow } from "../lib/useNow";
import { useComposer } from "../forms/Composer";
import { actions } from "../data/store";
import { Button } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { Glass } from "../ui/Glass";
import { TaskRow } from "../ui/TaskRow";

type View = "all" | "today" | "upcoming" | "overdue" | "completed";
const VIEWS: { id: View; label: string }[] = [
  { id: "all", label: "Open" },
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "overdue", label: "Overdue" },
  { id: "completed", label: "Completed" },
];

export function Tasks() {
  const { tasks, settings } = useData();
  const { today } = useNow(settings.timeZone);
  const composer = useComposer();
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const [priority, setPriority] = useState<Priority | "all">("all");

  const counts = useMemo(() => ({
    all: tasks.filter((t) => !t.done).length,
    today: tasks.filter((t) => !t.done && t.dueDate === today).length,
    upcoming: tasks.filter((t) => !t.done && t.dueDate !== null && t.dueDate > today).length,
    overdue: tasks.filter((t) => isOverdue(t, today)).length,
    completed: tasks.filter((t) => t.done).length,
  }), [tasks, today]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (category !== "all" && t.category !== category) return false;
      if (priority !== "all" && t.priority !== priority) return false;
      if (q && !`${t.title} ${t.description}`.toLowerCase().includes(q)) return false;
      switch (view) {
        case "all": return !t.done;
        case "today": return !t.done && t.dueDate === today;
        case "upcoming": return !t.done && t.dueDate !== null && t.dueDate > today;
        case "overdue": return isOverdue(t, today);
        case "completed": return t.done;
      }
    });
    return view === "completed"
      ? [...list].sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
      : sortTasks(list);
  }, [tasks, view, query, category, priority, today]);

  const groups = useMemo(() => {
    if (view !== "all") return [{ title: "", items: visible }];
    const g = [
      { title: "Overdue", items: visible.filter((t) => isOverdue(t, today)) },
      { title: "Today", items: visible.filter((t) => t.dueDate === today) },
      { title: "Next 7 days", items: visible.filter((t) => t.dueDate && t.dueDate > today && t.dueDate <= addDays(today, 7)) },
      { title: "Later", items: visible.filter((t) => t.dueDate && t.dueDate > addDays(today, 7)) },
      { title: "No due date", items: visible.filter((t) => !t.dueDate) },
    ];
    return g.filter((x) => x.items.length > 0);
  }, [visible, view, today]);

  const filtering = query.trim() !== "" || category !== "all" || priority !== "all";

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Tasks</p>
          <h1 className="page-title">What needs doing</h1>
          <p className="page-sub">{counts.all} open · {counts.completed} completed</p>
        </div>
        <Button variant="primary" icon="plus" onClick={() => composer.newTask()}>Add task</Button>
      </header>

      <Glass className="task-toolbar" pad="sm">
        <div className="segmented" role="group" aria-label="Task view">
          {VIEWS.map((v) => (
            <button key={v.id} aria-pressed={view === v.id} onClick={() => setView(v.id)}>
              {v.label} <span aria-hidden="true">· {counts[v.id]}</span>
              <span className="sr-only"> ({counts[v.id]})</span>
            </button>
          ))}
        </div>
        <div className="task-toolbar-row">
          <div className="field search">
            <label className="sr-only" htmlFor="task-search">Search tasks</label>
            <input id="task-search" className="input" type="search" placeholder="Search tasks" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <details className="filters"><summary>Filters</summary>
          <div className="field">
            <label className="sr-only" htmlFor="task-cat">Category</label>
            <select id="task-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value as Category | "all")}>
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="sr-only" htmlFor="task-prio">Priority</label>
            <select id="task-prio" className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority | "all")}>
              <option value="all">Any priority</option>
              {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
            </select>
          </div>
          </details>
        </div>
      </Glass>

      {visible.length === 0 ? (
        <Glass>
          {tasks.length === 0 ? (
            <EmptyState
              title="No tasks yet"
              actions={
                <>
                  <Button variant="primary" icon="plus" onClick={() => composer.newTask()}>Add your first task</Button>
                  <Button onClick={() => actions.loadDemoData()}>Load demo data</Button>
                </>
              }
            >
              Capture what needs doing and it will show up on Today and in your Planner. Demo data is clearly labelled and removable.
            </EmptyState>
          ) : filtering ? (
            <EmptyState title="No matching tasks" actions={<Button icon="search" onClick={() => { setQuery(""); setCategory("all"); setPriority("all"); }}>Clear filters</Button>}>
              Nothing matches your search and filters.
            </EmptyState>
          ) : (
            <EmptyState title={view === "completed" ? "Nothing completed yet" : view === "overdue" ? "Nothing overdue" : "All clear"}>
              {view === "completed" ? "Tasks you finish will be listed here." : "There are no tasks in this view."}
            </EmptyState>
          )}
        </Glass>
      ) : (
        <Glass pad="sm">
          {groups.map((g) => (
            <section key={g.title || "list"} aria-label={g.title || "Tasks"}>
              {g.title && <h2 className="eyebrow task-group-title">{g.title} · {g.items.length}</h2>}
              <ul className="task-list">
                {g.items.map((t) => <TaskRow key={t.id} task={t} today={today} onOpen={composer.editTask} />)}
              </ul>
            </section>
          ))}
        </Glass>
      )}
      <span className="sr-only" aria-live="polite">{visible.length} tasks shown</span>
    </div>
  );
}
