import { useState, type FormEvent } from "react";
import { actions, useData } from "../data/store";
import { CATEGORIES, REPEATS, type CalendarEvent, type Category, type Repeat } from "../data/types";
import { inputToMinutes, isDateString, minutesToInput } from "../lib/dates";
import { CATEGORY_LABEL, REPEAT_LABEL } from "../lib/labels";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { SelectField, TextArea, TextField } from "../ui/Field";

export function EventForm({ event, defaultDate, onClose }: { event?: CalendarEvent; defaultDate: string; onClose: () => void }) {
  useData(); // keep settings-driven pieces fresh
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [date, setDate] = useState(event?.date ?? defaultDate);
  const [allDay, setAllDay] = useState(event?.allDay ?? false);
  const [start, setStart] = useState(minutesToInput(event?.start ?? 9 * 60));
  const [end, setEnd] = useState(minutesToInput(event?.end ?? 10 * 60));
  const [category, setCategory] = useState<Category>(event?.category ?? "personal");
  const [repeat, setRepeat] = useState<Repeat>(event?.repeat ?? "none");
  const [repeatUntil, setRepeatUntil] = useState(event?.repeatUntil ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "Give the event a title.";
    if (!isDateString(date)) next.date = "Enter a valid date.";
    const s = inputToMinutes(start);
    const en = inputToMinutes(end);
    if (!allDay) {
      if (s === null) next.start = "Enter a start time.";
      if (en === null) next.end = "Enter an end time.";
      if (s !== null && en !== null && en <= s) next.end = "The end must be after the start.";
    }
    if (repeatUntil && (!isDateString(repeatUntil) || repeatUntil < date)) next.repeatUntil = "Choose a date on or after the event.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const data = {
      title: title.trim(), description: description.trim(), location: location.trim(), date, allDay,
      start: allDay ? 0 : (s as number), end: allDay ? 1440 : (en as number),
      category, repeat, repeatUntil: repeat !== "none" && repeatUntil ? repeatUntil : null,
    };
    if (event) actions.updateEvent(event.id, data);
    else actions.addEvent(data);
    onClose();
  };

  return (
    <Dialog title={event ? "Edit event" : "New event"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <TextField className="span-2" label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} required autoComplete="off" />
          <TextField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} required />
          <div className="field">
            <span className="field-label">&nbsp;</span>
            <label className="check"><input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> All day</label>
          </div>
          {!allDay && (
            <>
              <TextField label="Starts" type="time" value={start} onChange={(e) => setStart(e.target.value)} error={errors.start} />
              <TextField label="Ends" type="time" value={end} onChange={(e) => setEnd(e.target.value)} error={errors.end} />
            </>
          )}
          <TextField className="span-2" label="Location (optional)" value={location} onChange={(e) => setLocation(e.target.value)} autoComplete="off" />
          <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </SelectField>
          <SelectField label="Repeats" value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
            {REPEATS.map((r) => <option key={r} value={r}>{REPEAT_LABEL[r]}</option>)}
          </SelectField>
          {repeat !== "none" && (
            <TextField className="span-2" label="Repeat until (optional)" type="date" value={repeatUntil} onChange={(e) => setRepeatUntil(e.target.value)} error={errors.repeatUntil}
              hint="Edits and deletes apply to the whole series." />
          )}
          <TextArea className="span-2" label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="dialog-actions">
          {event && (confirmDelete ? (
            <Button variant="danger" className="spacer" onClick={() => { actions.deleteEvent(event.id); onClose(); }}>Confirm delete</Button>
          ) : (
            <Button variant="ghost" icon="trash" className="spacer" onClick={() => setConfirmDelete(true)}>Delete</Button>
          ))}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">{event ? "Save changes" : "Add event"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
