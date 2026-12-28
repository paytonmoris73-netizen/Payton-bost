import { useState, type FormEvent } from "react";
import { actions } from "../data/store";
import { CATEGORIES, PRIORITIES, REPEATS, type Category, type Priority, type Repeat, type Task } from "../data/types";
import { isDateString } from "../lib/dates";
import { CATEGORY_LABEL, PRIORITY_LABEL, REPEAT_LABEL } from "../lib/labels";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { SelectField, TextArea, TextField } from "../ui/Field";

export function TaskForm({ task, defaultDate, onClose }: { task?: Task; defaultDate?: string; onClose: () => void }) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [category, setCategory] = useState<Category>(task?.category ?? "personal");
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? defaultDate ?? "");
  const [repeat, setRepeat] = useState<Repeat>(task?.repeat ?? "none");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "Give the task a title.";
    if (title.length > 300) next.title = "Keep the title under 300 characters.";
    if (dueDate && !isDateString(dueDate)) next.dueDate = "Enter a valid date.";
    if (repeat !== "none" && !dueDate) next.dueDate = "A repeating task needs a due date to repeat from.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const data = { title: title.trim(), description: description.trim(), category, priority, dueDate: dueDate || null, repeat };
    if (task) actions.updateTask(task.id, data);
    else actions.addTask(data);
    onClose();
  };

  return (
    <Dialog title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <TextField className="span-2" label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} required autoComplete="off" />
          <TextArea className="span-2" label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </SelectField>
          <SelectField label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
          </SelectField>
          <TextField label="Due date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} error={errors.dueDate} />
          <SelectField label="Repeats" value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
            {REPEATS.map((r) => <option key={r} value={r}>{REPEAT_LABEL[r]}</option>)}
          </SelectField>
        </div>
        <div className="dialog-actions">
          {task && (confirmDelete ? (
            <Button variant="danger" className="spacer" onClick={() => { actions.deleteTask(task.id); onClose(); }}>Confirm delete</Button>
          ) : (
            <Button variant="ghost" icon="trash" className="spacer" onClick={() => setConfirmDelete(true)}>Delete</Button>
          ))}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">{task ? "Save changes" : "Add task"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
