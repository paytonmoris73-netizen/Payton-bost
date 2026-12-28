import { useEffect, useMemo, useState, type FormEvent } from "react";
import { actions, newId, nowIso, useData } from "../data/store";
import type { Goal } from "../data/types";
import { formatDate } from "../lib/dates";
import { goalProgress } from "../lib/progress";
import { useRouteParam } from "../lib/route";
import { Button } from "../ui/Button";
import { ConfirmButton } from "../ui/ConfirmButton";
import { Dialog } from "../ui/Dialog";
import { EmptyState } from "../ui/EmptyState";
import { TextArea, TextField } from "../ui/Field";
import { Glass } from "../ui/Glass";
import { PageHead } from "../ui/PageHead";
import { ProgressRing } from "../ui/ProgressRing";

export function Goals() {
  const { goals, tasks } = useData();
  const param = useRouteParam();
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const [showDone, setShowDone] = useState(false);

  useEffect(() => {
    const g = goals.find((x) => x.id === param);
    if (g) setEditing(g);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param]);

  const active = useMemo(() => goals.filter((g) => !g.completed), [goals]);
  const completed = useMemo(() => goals.filter((g) => g.completed), [goals]);
  const shown = showDone ? completed : active;

  return (
    <div className="page">
      <PageHead eyebrow="Goals" title="What you're working towards" sub={`${active.length} active · ${completed.length} completed`}
        actions={<Button variant="primary" icon="plus" onClick={() => setEditing("new")}>New goal</Button>} />
      <div className="segmented" role="group" aria-label="Goal status" style={{ justifySelf: "start" }}>
        <button aria-pressed={!showDone} onClick={() => setShowDone(false)}>Active · {active.length}</button>
        <button aria-pressed={showDone} onClick={() => setShowDone(true)}>Completed · {completed.length}</button>
      </div>

      {shown.length === 0 ? (
        <Glass>
          <EmptyState title={showDone ? "No completed goals yet" : "No goals yet"}
            actions={!showDone ? <Button variant="primary" icon="plus" onClick={() => setEditing("new")}>Set your first goal</Button> : undefined}>
            {showDone ? "Goals you complete will be kept here." : "A goal can have milestones and linked tasks. Progress comes from what you finish."}
          </EmptyState>
        </Glass>
      ) : (
        <div className="card-grid">
          {shown.map((g) => {
            const p = goalProgress(g, tasks);
            return (
              <div key={g.id} className="goal" role="group" aria-label={g.title}>
                <Glass className="goal-hero" as="article" aria-label={`${g.title} progress`}>
                  {p ? <ProgressRing value={p.pct} size={104} label={`${p.done} of ${p.total} done`} /> : <div style={{ width: 104 }} />}
                  <div style={{ minWidth: 0 }}>
                    <h2 className="section-title">{g.title}</h2>
                    <p className="page-sub">{p ? `${Math.round(p.pct * 100)}% complete` : "No progress yet"}</p>
                    <p className="field-hint">
                      {g.targetDate ? `Target ${formatDate(g.targetDate, { month: "short", day: "numeric", year: "numeric" })}` : "No target date"}
                      {g.demo && <> · <span className="chip chip--demo">Demo</span></>}
                    </p>
                  </div>
                </Glass>
                <Glass aria-label={`${g.title} milestones`}>
                  {g.description && <p className="page-sub" style={{ marginBottom: 8 }}>{g.description}</p>}
                  <h3 className="section-title" style={{ marginBottom: 6 }}>Milestones</h3>
                  {g.milestones.length > 0 && (
                    <ul className="mini-list milestones">
                      {g.milestones.map((m) => (
                        <li key={m.id}>
                          <label className="check">
                            <input type="checkbox" checked={m.done} onChange={() => actions.save("goals", { ...g, milestones: g.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)) })} />
                            <span>{m.title}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!p && <p className="field-hint">Add milestones or link tasks to see progress.</p>}
                  <div className="actions-row" style={{ justifyContent: "flex-start", marginTop: 12 }}>
                    <Button size="sm" icon="edit" onClick={() => setEditing(g)}>Edit</Button>
                    <Button size="sm" onClick={() => actions.save("goals", { ...g, completed: !g.completed })}>{g.completed ? "Reopen" : "Mark complete"}</Button>
                  </div>
                </Glass>
              </div>
            );
          })}
        </div>
      )}
      {editing && <GoalForm goal={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function GoalForm({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const { tasks } = useData();
  const [title, setTitle] = useState(goal?.title ?? "");
  const [description, setDescription] = useState(goal?.description ?? "");
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? "");
  const [milestones, setMilestones] = useState(goal?.milestones ?? []);
  const [newMs, setNewMs] = useState("");
  const [taskIds, setTaskIds] = useState<string[]>(goal?.taskIds ?? []);
  const [error, setError] = useState<string | null>(null);

  const addMs = () => {
    if (!newMs.trim()) return;
    setMilestones((m) => [...m, { id: newId(), title: newMs.trim(), done: false }]);
    setNewMs("");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError("Give the goal a title."); return; }
    const ms = newMs.trim() ? [...milestones, { id: newId(), title: newMs.trim(), done: false }] : milestones;
    actions.save("goals", {
      id: goal?.id ?? newId(), title: title.trim(), description: description.trim(), targetDate: targetDate || null, milestones: ms, taskIds,
      completed: goal?.completed ?? false, createdAt: goal?.createdAt ?? nowIso(), ...(goal?.demo ? { demo: true } : {}),
    });
    onClose();
  };

  const linkable = tasks.filter((t) => !t.done || taskIds.includes(t.id));

  return (
    <Dialog title={goal ? "Edit goal" : "New goal"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <TextField className="span-2" label="Goal" value={title} onChange={(e) => setTitle(e.target.value)} error={error} autoComplete="off" />
          <TextArea className="span-2" label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <TextField className="span-2" label="Target date (optional)" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          <div className="field span-2">
            <span className="field-label">Milestones</span>
            <ul className="mini-list">
              {milestones.map((m) => (
                <li key={m.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ flex: 1 }}>{m.title}</span>
                  <Button size="sm" variant="ghost" aria-label={`Remove milestone ${m.title}`} onClick={() => setMilestones((x) => x.filter((y) => y.id !== m.id))}>Remove</Button>
                </li>
              ))}
            </ul>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="input" aria-label="New milestone" placeholder="Add a milestone" value={newMs} onChange={(e) => setNewMs(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMs(); } }} />
              <Button onClick={addMs}>Add</Button>
            </div>
          </div>
          {linkable.length > 0 && (
            <fieldset className="field span-2" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="field-label">Linked tasks</legend>
              <div className="link-list">
                {linkable.map((t) => (
                  <label key={t.id} className="check">
                    <input type="checkbox" checked={taskIds.includes(t.id)} onChange={(e) => setTaskIds((ids) => (e.target.checked ? [...ids, t.id] : ids.filter((i) => i !== t.id)))} />
                    {t.title}
                  </label>
                ))}
              </div>
              <span className="field-hint">With no milestones, progress is the share of linked tasks completed.</span>
            </fieldset>
          )}
        </div>
        <div className="dialog-actions">
          {goal && <ConfirmButton className="spacer" label="Delete" onConfirm={() => { actions.remove("goals", goal.id); onClose(); }} />}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">{goal ? "Save changes" : "Add goal"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
