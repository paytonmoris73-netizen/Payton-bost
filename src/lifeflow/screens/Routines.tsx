import { useEffect, useState, type FormEvent } from "react";
import { actions, newId, nowIso, useData } from "../data/store";
import { HABIT_GROUPS, type Habit, type HabitGroup } from "../data/types";
import { formatDate } from "../lib/dates";
import { feedback } from "../lib/feedback";
import { habitWeek } from "../lib/progress";
import { useRouteParam } from "../lib/route";
import { useNow } from "../lib/useNow";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/IconTile";
import { ConfirmButton } from "../ui/ConfirmButton";
import { Dialog } from "../ui/Dialog";
import { EmptyState } from "../ui/EmptyState";
import { SelectField, TextField } from "../ui/Field";
import { Glass } from "../ui/Glass";
import { PageHead } from "../ui/PageHead";

const GROUP_LABEL: Record<HabitGroup, string> = { morning: "Morning routine", evening: "Evening routine", anytime: "Anytime" };
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function Routines() {
  const { habits, settings } = useData();
  const { today } = useNow(settings.timeZone);
  const param = useRouteParam();
  const [editing, setEditing] = useState<Habit | "new" | null>(null);

  useEffect(() => {
    const h = habits.find((x) => x.id === param);
    if (h) setEditing(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param]);

  const toggle = (h: Habit, date: string) => {
    if (!h.completions.includes(date)) feedback("success");
    actions.save("habits", { ...h, completions: h.completions.includes(date) ? h.completions.filter((d) => d !== date) : [...h.completions, date] });
  };

  const active = habits.filter((h) => !h.paused);
  const doneToday = active.filter((h) => h.completions.includes(today) && h.days.includes(new Date(today + "T00:00:00Z").getUTCDay())).length;
  const dueToday = active.filter((h) => h.days.includes(new Date(today + "T00:00:00Z").getUTCDay())).length;

  const [tab, setTab] = useState<"routines" | "habits">("routines");
  return (
    <div className="page">
      <PageHead eyebrow="Routines" title="Habits that fit your week"
        sub={dueToday > 0 ? `${doneToday} of ${dueToday} planned for today done. Missing a day is fine: just pick it up again.` : "Nothing planned for today."}
        actions={<Button variant="primary" icon="plus" onClick={() => setEditing("new")}>New habit</Button>} />

      <div className="segmented" role="tablist" aria-label="Routines or habits">
        <button type="button" role="tab" aria-selected={tab === "routines"} onClick={() => setTab("routines")}>My routines</button>
        <button type="button" role="tab" aria-selected={tab === "habits"} onClick={() => setTab("habits")}>Habits</button>
      </div>

      {habits.length === 0 ? (
        <Glass>
          <EmptyState title="No habits yet" actions={<Button variant="primary" icon="plus" onClick={() => setEditing("new")}>Create a habit</Button>}>
            Build a morning or evening routine, or track reading, studying and exercise. You choose the days.
          </EmptyState>
        </Glass>
      ) : (
        HABIT_GROUPS.filter((g) => (tab === "routines" ? g !== "anytime" : g === "anytime")).map((g) => {
          const list = habits.filter((h) => h.group === g);
          if (list.length === 0) return null;
          return (
            <section key={g} aria-labelledby={`g-${g}`}>
              <h2 className="section-title" id={`g-${g}`} style={{ marginBottom: 8 }}>{GROUP_LABEL[g]}</h2>
              <div className="task-list">
                {list.map((h) => {
                  const w = habitWeek(h, today, settings.weekStartsOn);
                  return (
                    <Glass key={h.id} tone="strong" pad="sm" as="article" aria-label={h.title} style={h.paused ? { opacity: 0.7 } : undefined}>
                      <div className="habit-head">
                        <IconTile icon={g === "morning" ? "today" : g === "evening" ? "moon" : "tasks"} tone={g === "morning" ? "orange" : g === "evening" ? "purple" : "green"} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong>{h.title}</strong>
                          <p className="page-sub">
                            {h.paused ? "Paused" : w.due > 0 ? `This week: ${w.done} of ${w.due} so far` : "Nothing due yet this week"}
                            {h.demo && <> · <span className="chip chip--demo">Demo</span></>}
                          </p>
                        </div>
                        {(() => {
                          const td = w.days.find((d) => d.date === today);
                          const can = !!td && td.scheduled && !h.paused;
                          return <button type="button" role="switch" className="switch" aria-checked={!!td?.done} disabled={!can} aria-label={`${h.title}: done today`} onClick={() => td && toggle(h, today)}><span /></button>;
                        })()}
                      </div>
                      <details className="habit-more">
                        <summary>Week, edit and pause</summary>
                        <div className="actions-row">
                          <Button size="sm" icon="edit" onClick={() => setEditing(h)}>Edit</Button>
                          <Button size="sm" onClick={() => actions.save("habits", { ...h, paused: !h.paused })}>{h.paused ? "Resume" : "Pause"}</Button>
                        </div>
                      <div className="habit-week" role="group" aria-label={`${h.title}, this week`}>
                        {w.days.map((d) => (
                          <button key={d.date} className="habit-day" aria-pressed={d.done} disabled={!d.scheduled || d.future || h.paused} data-today={d.date === today}
                            aria-label={`${h.title}, ${formatDate(d.date, { weekday: "long", month: "long", day: "numeric" })}: ${d.done ? "done" : d.scheduled ? "not done" : "not scheduled"}`}
                            onClick={() => toggle(h, d.date)}>
                            <small>{DAY_LABELS[new Date(d.date + "T00:00:00Z").getUTCDay()]}</small>
                            <span>{d.done ? "✓" : d.scheduled ? "○" : "–"}</span>
                          </button>
                        ))}
                      </div>
                      </details>
                    </Glass>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
      {editing && <HabitForm habit={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function HabitForm({ habit, onClose }: { habit?: Habit; onClose: () => void }) {
  const [title, setTitle] = useState(habit?.title ?? "");
  const [group, setGroup] = useState<HabitGroup>(habit?.group ?? "anytime");
  const [days, setDays] = useState<number[]>(habit?.days ?? [0, 1, 2, 3, 4, 5, 6]);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError("Give the habit a name."); return; }
    if (days.length === 0) { setError("Choose at least one day."); return; }
    actions.save("habits", {
      id: habit?.id ?? newId(), title: title.trim(), group, days: [...days].sort(), paused: habit?.paused ?? false,
      completions: habit?.completions ?? [], createdAt: habit?.createdAt ?? nowIso(), ...(habit?.demo ? { demo: true } : {}),
    });
    onClose();
  };

  return (
    <Dialog title={habit ? "Edit habit" : "New habit"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <TextField className="span-2" label="Habit" value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" error={error && !title.trim() ? error : null} />
          <SelectField className="span-2" label="Part of the day" value={group} onChange={(e) => setGroup(e.target.value as HabitGroup)}>
            {HABIT_GROUPS.map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}
          </SelectField>
          <fieldset className="field span-2" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="field-label">Days</legend>
            <div className="segmented" role="group">
              {DAY_LABELS.map((d, i) => (
                <button key={d} type="button" aria-pressed={days.includes(i)} onClick={() => setDays((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}>{d}</button>
              ))}
            </div>
            {error && title.trim() && <span className="field-error" role="alert">{error}</span>}
          </fieldset>
        </div>
        <div className="dialog-actions">
          {habit && <ConfirmButton className="spacer" label="Delete" onConfirm={() => { actions.remove("habits", habit.id); onClose(); }} />}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">{habit ? "Save changes" : "Add habit"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
