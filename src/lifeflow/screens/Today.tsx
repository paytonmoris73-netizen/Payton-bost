import { useMemo } from "react";
import { actions, useData } from "../data/store";
import { addDays, formatDate, formatMinutes, greetingFor, occurrencesBetween, todayIn } from "../lib/dates";
import { useNow } from "../lib/useNow";
import { isOverdue, sortTasks } from "../lib/taskLogic";
import { useComposer } from "../forms/Composer";
import { Button } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { EventCard } from "../ui/EventCard";
import { Glass } from "../ui/Glass";
import { BarChart } from "../ui/BarChart";
import { IconTile } from "../ui/IconTile";
import { ProgressRing } from "../ui/ProgressRing";
import { TaskRow } from "../ui/TaskRow";
import { hrefFor } from "../lib/route";

export function Today() {
  const { tasks, events, settings } = useData();
  const { today, minutes } = useNow(settings.timeZone);
  const composer = useComposer();

  const todays = useMemo(() => occurrencesBetween(events, today, today), [events, today]);
  const upcoming = useMemo(() => occurrencesBetween(events, addDays(today, 1), addDays(today, 7)), [events, today]);
  const dueToday = useMemo(() => sortTasks(tasks.filter((t) => t.dueDate === today)), [tasks, today]);
  const overdue = useMemo(() => sortTasks(tasks.filter((t) => isOverdue(t, today))), [tasks, today]);
  const upcomingTasks = useMemo(
    () => sortTasks(tasks.filter((t) => !t.done && t.dueDate && t.dueDate > today && t.dueDate <= addDays(today, 7))),
    [tasks, today],
  );

  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({
        label: formatDate(d, { weekday: "narrow" }),
        value: tasks.filter((t) => t.completedAt && todayIn(settings.timeZone, new Date(t.completedAt)) === d).length,
      })),
    [tasks, today, settings.timeZone],
  );
  const doneToday = dueToday.filter((t) => t.done).length;
  const totalToday = dueToday.length;
  const hasAnything = tasks.length > 0 || events.length > 0;
  const hasDemo = tasks.some((t) => t.demo) || events.some((e) => e.demo);
  const firstName = settings.name.trim().split(/\s+/)[0];

  // Everything below is derived from stored data. This is a plain summary, not AI output.
  const summary = (() => {
    if (!hasAnything) return "Add your first task or event and your day will take shape here.";
    const parts: string[] = [];
    const pendingEvents = todays.filter((o) => o.event.allDay || o.event.end > minutes);
    parts.push(
      todays.length === 0
        ? "Nothing is scheduled on your calendar today."
        : `${todays.length} ${todays.length === 1 ? "event" : "events"} on your calendar today.`,
    );
    const next = pendingEvents.find((o) => !o.event.allDay && o.event.start >= minutes);
    if (next) parts.push(`Next up: ${next.event.title} at ${formatMinutes(next.event.start, settings.hour12)}.`);
    const open = dueToday.length - doneToday;
    if (totalToday > 0) parts.push(open === 0 ? "All of today's tasks are done." : `${open} of ${totalToday} tasks due today still open.`);
    if (overdue.length > 0) parts.push(`${overdue.length} overdue ${overdue.length === 1 ? "task needs" : "tasks need"} attention.`);
    return parts.join(" ");
  })();

  const nowIndex = todays.findIndex((o) => !o.event.allDay && o.event.start > minutes);
  const showNowAt = nowIndex === -1 ? todays.length : nowIndex;

  return (
    <div className="page">
      <header className="today-head">
        <div>
          <p className="eyebrow">
            {formatDate(today, { weekday: "long", month: "long", day: "numeric" })} · {formatMinutes(minutes, settings.hour12)}
          </p>
          <h1 className="page-title">
            {greetingFor(minutes)}
            {firstName ? ` ${firstName}.` : ""}
          </h1>
          <p className="page-sub">Let's make today count.</p>
        </div>
      </header>

      {hasDemo && (
        <div className="banner banner--demo" role="status">
          <span className="grow"><strong>Demo mode.</strong> You are looking at sample data, not your own plans.</span>
          <Button size="sm" onClick={() => actions.clearDemoData()}>Remove demo data</Button>
        </div>
      )}

      <Glass className="t-quick" aria-labelledby="quick-h">
        <h2 className="section-title" id="quick-h" style={{ marginBottom: 12 }}>Quick actions</h2>
        <div className="quick-tiles">
          <button type="button" className="quick-tile" onClick={() => composer.newTask(today)}><IconTile icon="plus" /><span>Add task</span></button>
          <button type="button" className="quick-tile" onClick={() => composer.newEvent(today)}><IconTile icon="planner" tone="purple" /><span>Add event</span></button>
          <a className="quick-tile" href={hrefFor("notes")}><IconTile icon="notes" tone="teal" /><span>New note</span></a>
        </div>
      </Glass>

      <div className="today-grid">
        <div className="today-col">
          <Glass className="t-day" aria-labelledby="timeline-h">
            <div className="section-head">
              <h2 className="section-title" id="timeline-h">Your day</h2>
              <a className="btn btn--ghost btn--sm" href={hrefFor("planner")}>Open planner</a>
            </div>
            {todays.length === 0 ? (
              <EmptyState
                title={hasAnything ? "A clear calendar today" : "Your day starts here"}
                actions={
                  <>
                    <Button variant="primary" icon="plus" onClick={() => composer.newEvent(today)}>Add an event</Button>
                    {!hasAnything && <Button onClick={() => actions.loadDemoData()}>Load demo data</Button>}
                  </>
                }
              >
                {hasAnything ? "Nothing is scheduled today. Enjoy the space, or plan something." : "Add events and tasks, or load clearly labelled sample data to explore the app."}
              </EmptyState>
            ) : (
              <ol className="timeline" aria-label="Today's schedule" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {todays.map((o, i) => (
                  <li key={o.key}>
                    {i === showNowAt && <NowLine minutes={minutes} hour12={settings.hour12} />}
                    <div className="tl-item" data-cat={o.event.category}>
                      <div className="tl-time">{o.event.allDay ? "All day" : formatMinutes(o.event.start, settings.hour12)}</div>
                      <div className="tl-rail"><span className="dot" /></div>
                      <EventCard event={o.event} hour12={settings.hour12} onOpen={composer.editEvent} dim={!o.event.allDay && o.event.end <= minutes} />
                    </div>
                  </li>
                ))}
                {showNowAt === todays.length && <li><NowLine minutes={minutes} hour12={settings.hour12} /></li>}
              </ol>
            )}
          </Glass>

          <Glass className="t-tasks" aria-labelledby="tasks-h">
            <div className="section-head">
              <h2 className="section-title" id="tasks-h">Tasks for today</h2>
              <a className="btn btn--ghost btn--sm" href={hrefFor("tasks")}>All tasks</a>
            </div>
            {overdue.length + dueToday.length === 0 ? (
              <EmptyState title="No tasks due today" actions={<Button icon="plus" onClick={() => composer.newTask(today)}>Add a task</Button>}>
                Tasks with today's due date, and anything overdue, appear here.
              </EmptyState>
            ) : (
              <ul className="task-list">
                {[...overdue, ...dueToday].map((t) => <TaskRow key={t.id} task={t} today={today} onOpen={composer.editTask} />)}
              </ul>
            )}
          </Glass>
        </div>

        <div className="today-col today-col--side">
          <Glass className="t-brief" tone="strong" aria-labelledby="brief-h">
            <div className="briefing">
              <h2 className="eyebrow" id="brief-h">Your day at a glance</h2>
              <p>{summary}</p>
              <span className="field-hint">Summarised from your own tasks and events. AI briefings arrive with the assistant.</span>
            </div>
          </Glass>

          <Glass className="t-progress" aria-labelledby="progress-h">
            <h2 className="section-title" id="progress-h" style={{ marginBottom: 12 }}>Progress</h2>
            {totalToday === 0 ? (
              <p className="page-sub">Progress appears once you have tasks due today.</p>
            ) : (
              <div className="progress-wrap">
                <ProgressRing value={doneToday / totalToday} label={`${doneToday} of ${totalToday} tasks due today completed`} />
                <div className="progress-text">
                  <strong>{doneToday} of {totalToday}</strong>
                  <span className="page-sub">tasks due today done</span>
                </div>
                <div className="progress-bars"><BarChart data={week} label="Tasks completed in the last 7 days" unit="tasks" /></div>
              </div>
            )}
          </Glass>

          <Glass className="t-upcoming" aria-labelledby="upcoming-h">
            <h2 className="section-title" id="upcoming-h" style={{ marginBottom: 8 }}>Upcoming · next 7 days</h2>
            {upcoming.length + upcomingTasks.length === 0 ? (
              <p className="page-sub">Nothing coming up this week.</p>
            ) : (
              <ul className="mini-list">
                {[
                  ...upcoming.map((o) => ({ key: o.key, date: o.date, title: o.event.title, meta: o.event.allDay ? "All day" : formatMinutes(o.event.start, settings.hour12), kind: "Event" })),
                  ...upcomingTasks.map((t) => ({ key: t.id, date: t.dueDate as string, title: t.title, meta: "Task due", kind: "Task" })),
                ]
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .slice(0, 8)
                  .map((u) => (
                    <li key={u.key} className="upcoming-item">
                      <div className="upcoming-date"><b>{formatDate(u.date, { day: "numeric" })}</b><small>{formatDate(u.date, { month: "short" })}</small></div>
                      <div className="upcoming-body">
                        <div className="t">{u.title}</div>
                        <div className="m">{u.kind} · {u.meta}</div>
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </Glass>
        </div>
      </div>
    </div>
  );
}

function NowLine({ minutes, hour12 }: { minutes: number; hour12: boolean }) {
  return (
    <div className="tl-now-line" role="separator" aria-label={`Now, ${formatMinutes(minutes, hour12)}`}>
      Now
    </div>
  );
}
