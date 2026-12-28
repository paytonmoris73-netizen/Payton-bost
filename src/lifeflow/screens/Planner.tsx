import { useEffect, useMemo, useRef, useState } from "react";
import { useData } from "../data/store";
import type { CalendarEvent, Task } from "../data/types";
import {
  addDays, addMonths, formatDate, formatMinutes, monthGrid, occurrencesBetween, startOfWeek, weekday,
  type Occurrence,
} from "../lib/dates";
import { sortTasks } from "../lib/taskLogic";
import { useNow } from "../lib/useNow";
import { useComposer } from "../forms/Composer";
import { Button, IconButton } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { EventCard } from "../ui/EventCard";
import { Glass } from "../ui/Glass";
import { TaskRow } from "../ui/TaskRow";

type View = "day" | "week" | "month" | "agenda";
const VIEWS: View[] = ["day", "week", "month", "agenda"];
const HOUR_H = 56;
const AGENDA_DAYS = 30;

export function Planner() {
  const { settings } = useData();
  const { today, minutes } = useNow(settings.timeZone);
  const composer = useComposer();
  const [view, setView] = useState<View>("day");
  const [anchor, setAnchor] = useState(today);

  const step = (dir: 1 | -1) => {
    setAnchor((a) => (view === "day" ? addDays(a, dir) : view === "week" ? addDays(a, 7 * dir) : view === "month" ? addMonths(a, dir) : addDays(a, AGENDA_DAYS * dir)));
  };

  const title = (() => {
    if (view === "day") return formatDate(anchor, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    if (view === "month") return formatDate(anchor, { month: "long", year: "numeric" });
    if (view === "week") {
      const s = startOfWeek(anchor, settings.weekStartsOn);
      return `${formatDate(s, { month: "short", day: "numeric" })} – ${formatDate(addDays(s, 6), { month: "short", day: "numeric", year: "numeric" })}`;
    }
    return `Next ${AGENDA_DAYS} days from ${formatDate(anchor, { month: "short", day: "numeric" })}`;
  })();

  const openDay = (d: string) => { setAnchor(d); setView("day"); };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Planner</p>
          <h1 className="page-title">Your calendar</h1>
        </div>
        <div className="quick-actions">
          <Button variant="primary" icon="plus" onClick={() => composer.newEvent(anchor)}>Add event</Button>
          <Button icon="plus" onClick={() => composer.newTask(anchor)}>Add task</Button>
        </div>
      </header>

      <div className="planner-bar">
        <div className="planner-nav" role="group" aria-label="Date navigation">
          <IconButton variant="glass" icon="chevronLeft" label={`Previous ${view === "agenda" ? "period" : view}`} onClick={() => step(-1)} />
          <Button onClick={() => setAnchor(today)} disabled={anchor === today}>Today</Button>
          <IconButton variant="glass" icon="chevronRight" label={`Next ${view === "agenda" ? "period" : view}`} onClick={() => step(1)} />
          <h2 className="planner-title" aria-live="polite">{title}</h2>
        </div>
        <div className="segmented" role="group" aria-label="Calendar view">
          {VIEWS.map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => setView(v)} style={{ textTransform: "capitalize" }}>{v}</button>
          ))}
        </div>
      </div>

      {view === "day" && <DayView date={anchor} today={today} nowMinutes={minutes} />}
      {view === "week" && <WeekView anchor={anchor} today={today} onOpenDay={openDay} />}
      {view === "month" && <MonthView anchor={anchor} today={today} onOpenDay={openDay} />}
      {view === "agenda" && <AgendaView from={anchor} today={today} />}
    </div>
  );
}

/* ---------------- Day ---------------- */

interface Placed { occ: Occurrence; col: number; cols: number }

function layoutDay(occs: Occurrence[]): Placed[] {
  const timed = occs.filter((o) => !o.event.allDay).sort((a, b) => a.event.start - b.event.start || a.event.end - b.event.end);
  const placed: Placed[] = [];
  let cluster: Placed[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const cols = Math.max(1, ...cluster.map((p) => p.col + 1));
    cluster.forEach((p) => (p.cols = cols));
    placed.push(...cluster);
    cluster = [];
  };
  for (const occ of timed) {
    if (cluster.length && occ.event.start >= clusterEnd) flush();
    const used = cluster.filter((p) => p.occ.event.end > occ.event.start).map((p) => p.col);
    let col = 0;
    while (used.includes(col)) col++;
    cluster.push({ occ, col, cols: 1 });
    clusterEnd = Math.max(clusterEnd, occ.event.end);
  }
  flush();
  return placed;
}

function DayView({ date, today, nowMinutes }: { date: string; today: string; nowMinutes: number }) {
  const { events, tasks, settings } = useData();
  const composer = useComposer();
  const scroller = useRef<HTMLDivElement>(null);
  const occs = useMemo(() => occurrencesBetween(events, date, date), [events, date]);
  const allDay = occs.filter((o) => o.event.allDay);
  const placed = useMemo(() => layoutDay(occs), [occs]);
  const dayTasks = useMemo(() => sortTasks(tasks.filter((t) => t.dueDate === date)), [tasks, date]);

  useEffect(() => {
    const timed = occs.filter((o) => !o.event.allDay);
    const anchor = timed.length ? Math.min(...timed.map((o) => o.event.start)) / 60 - 1 : date === today ? nowMinutes / 60 - 1 : 7;
    scroller.current?.scrollTo({ top: Math.max(0, anchor * HOUR_H) });
    // Only reposition when the visible day changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  return (
    <div className="today-grid">
      <Glass className="today-col" pad="sm">
        {allDay.length > 0 && (
          <div className="allday-row">
            {allDay.map((o) => <EventCard key={o.key} event={o.event} hour12={settings.hour12} onOpen={composer.editEvent} />)}
          </div>
        )}
        {occs.length === 0 && (
          <p className="page-sub" style={{ padding: "4px 8px 12px" }}>No events on this day.</p>
        )}
        <div ref={scroller} style={{ maxHeight: "min(68vh, 720px)", overflow: "auto" }} tabIndex={0} role="region" aria-label="Day schedule, scrollable">
          <div className="day-grid">
            <div className="hours" aria-hidden="true">
              {Array.from({ length: 24 }, (_, h) => <div key={h} className="hour-label">{h === 0 ? "" : formatMinutes(h * 60, settings.hour12)}</div>)}
            </div>
            <div className="hour-lines" style={{ height: 24 * HOUR_H }}>
              {date === today && <div className="now-line" style={{ top: (nowMinutes / 60) * HOUR_H }} aria-hidden="true" />}
              {placed.map(({ occ, col, cols }) => {
                const e = occ.event;
                const top = (e.start / 60) * HOUR_H;
                const height = Math.max(26, ((e.end - e.start) / 60) * HOUR_H - 2);
                return (
                  <button
                    key={occ.key}
                    className="grid-event"
                    data-cat={e.category}
                    style={{ top, height, left: `calc(${(col / cols) * 100}% + 4px)`, width: `calc(${100 / cols}% - 8px)` }}
                    onClick={() => composer.editEvent(e)}
                    aria-label={`Edit event: ${e.title}, ${formatMinutes(e.start, settings.hour12)} to ${formatMinutes(e.end, settings.hour12)}`}
                  >
                    <b>{e.title}</b>
                    {height > 40 && <small>{formatMinutes(e.start, settings.hour12)} – {formatMinutes(e.end, settings.hour12)}</small>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Glass>
      <Glass className="today-col" pad="sm">
        <h3 className="section-title" style={{ marginBottom: 8 }}>Tasks due</h3>
        {dayTasks.length === 0 ? (
          <p className="page-sub">No tasks due on this day.</p>
        ) : (
          <ul className="task-list">{dayTasks.map((t) => <TaskRow key={t.id} task={t} today={today} onOpen={composer.editTask} />)}</ul>
        )}
      </Glass>
    </div>
  );
}

/* ---------------- Week ---------------- */

function WeekView({ anchor, today, onOpenDay }: { anchor: string; today: string; onOpenDay: (d: string) => void }) {
  const { events, tasks, settings } = useData();
  const composer = useComposer();
  const start = startOfWeek(anchor, settings.weekStartsOn);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const occs = useMemo(() => occurrencesBetween(events, days[0], days[6]), [events, start]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Glass pad="sm">
      <div className="week-grid">
        {days.map((d) => {
          const dayOccs = occs.filter((o) => o.date === d);
          const dayTasks = tasks.filter((t) => t.dueDate === d && !t.done);
          return (
            <div key={d} className="week-col">
              <button className="week-col-head" aria-current={d === today ? "date" : undefined} onClick={() => onOpenDay(d)} aria-label={`Open ${formatDate(d, { weekday: "long", month: "long", day: "numeric" })}`}>
                <small>{formatDate(d, { weekday: "short" })}</small>
                <b>{formatDate(d, { day: "numeric" })}</b>
              </button>
              <div className="week-col-events" style={{ display: "grid", gap: 6, alignContent: "start" }}>
                {dayOccs.map((o) => (
                  <button key={o.key} className="week-chip" data-cat={o.event.category} onClick={() => composer.editEvent(o.event)}>
                    <span>{o.event.title}</span>
                    <small>{o.event.allDay ? "All day" : formatMinutes(o.event.start, settings.hour12)}</small>
                  </button>
                ))}
                {dayTasks.map((t) => (
                  <button key={t.id} className="week-chip" data-cat={t.category} onClick={() => composer.editTask(t)} style={{ borderLeftStyle: "dashed" }}>
                    <span>☐ {t.title}</span>
                    <small>Task due</small>
                  </button>
                ))}
                {dayOccs.length + dayTasks.length === 0 && <span className="field-hint" style={{ padding: "4px 6px" }}>Free</span>}
              </div>
            </div>
          );
        })}
      </div>
    </Glass>
  );
}

/* ---------------- Month ---------------- */

function MonthView({ anchor, today, onOpenDay }: { anchor: string; today: string; onOpenDay: (d: string) => void }) {
  const { events, tasks, settings } = useData();
  const weeks = useMemo(() => monthGrid(anchor, settings.weekStartsOn), [anchor, settings.weekStartsOn]);
  const occs = useMemo(() => occurrencesBetween(events, weeks[0][0], weeks[weeks.length - 1][6]), [events, weeks]);
  const anchorMonth = anchor.slice(0, 7);
  const dow = weeks[0].map((d) => formatDate(d, { weekday: "short" }));
  return (
    <Glass pad="sm">
      <div className="month-grid">
        {dow.map((d) => <div key={d} className="month-dow">{d}</div>)}
        {weeks.flat().map((d) => {
          const dayOccs = occs.filter((o) => o.date === d);
          const taskCount = tasks.filter((t) => t.dueDate === d && !t.done).length;
          const label = `${formatDate(d, { weekday: "long", month: "long", day: "numeric" })}: ${dayOccs.length} events, ${taskCount} tasks due`;
          return (
            <button key={d} className="month-cell" data-outside={d.slice(0, 7) !== anchorMonth} data-selected={d === anchor} aria-current={d === today ? "date" : undefined} aria-label={label} onClick={() => onOpenDay(d)}>
              <span className="n">{Number(d.slice(8))}</span>
              {dayOccs.slice(0, 2).map((o) => <span key={o.key} className="mc-ev" data-cat={o.event.category}>{o.event.title}</span>)}
              {dayOccs.length > 2 && <span className="more">+{dayOccs.length - 2} more</span>}
              {taskCount > 0 && dayOccs.length <= 2 && <span className="more">{taskCount} {taskCount === 1 ? "task" : "tasks"}</span>}
              <span className="dots" aria-hidden="true">
                {dayOccs.slice(0, 3).map((o) => <span key={o.key} className="dot" data-cat={o.event.category} />)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="field-hint" style={{ marginTop: 8 }}>Week starts on {weekday(weeks[0][0]) === 1 ? "Monday" : "Sunday"}. Select a day to open it.</p>
    </Glass>
  );
}

/* ---------------- Agenda ---------------- */

function AgendaView({ from, today }: { from: string; today: string }) {
  const { events, tasks, settings } = useData();
  const composer = useComposer();
  const to = addDays(from, AGENDA_DAYS - 1);
  const occs = useMemo(() => occurrencesBetween(events, from, to), [events, from, to]);
  const dayKeys = useMemo(() => {
    const set = new Set<string>(occs.map((o) => o.date));
    tasks.forEach((t) => t.dueDate && !t.done && t.dueDate >= from && t.dueDate <= to && set.add(t.dueDate));
    return [...set].sort();
  }, [occs, tasks, from, to]);

  if (dayKeys.length === 0) {
    return (
      <Glass>
        <EmptyState title="Nothing planned" actions={<Button variant="primary" icon="plus" onClick={() => composer.newEvent(from)}>Add an event</Button>}>
          No events or task deadlines in this period.
        </EmptyState>
      </Glass>
    );
  }
  return (
    <Glass>
      {dayKeys.map((d) => {
        const dayTasks: Task[] = sortTasks(tasks.filter((t) => t.dueDate === d && !t.done));
        const dayEvents: CalendarEvent[] = occs.filter((o) => o.date === d).map((o) => o.event);
        return (
          <section key={d} className="agenda-day" aria-label={formatDate(d, { weekday: "long", month: "long", day: "numeric" })}>
            <h3>{d === today ? "Today · " : ""}{formatDate(d, { weekday: "long", month: "long", day: "numeric" })}</h3>
            {dayEvents.map((e) => <EventCard key={e.id} event={e} hour12={settings.hour12} onOpen={composer.editEvent} />)}
            {dayTasks.length > 0 && <ul className="task-list">{dayTasks.map((t) => <TaskRow key={t.id} task={t} today={today} onOpen={composer.editTask} />)}</ul>}
          </section>
        );
      })}
    </Glass>
  );
}


