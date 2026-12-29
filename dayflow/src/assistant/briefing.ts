import { addDays, formatRelative, formatTime, toKey } from '../logic/dates';
import { weekSummary } from '../logic/insights';
import { eventsOn, occursOn } from '../logic/recurrence';
import { doneSteps, isActive, scheduledOn, stepsOf } from '../logic/routines';
import { compareTasks, isOverdue, rankOf } from '../logic/tasks';
import { condition } from '../logic/weather';
import type { BriefingKind, BriefingSection, CalendarEvent, DateKey } from '../types';
import type { Block, Context, Reply } from './types';

export const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const bullets = (lines: string[]) => lines.map((l) => `• ${l}`).join('\n');

/** Open tasks worth doing on `day`, most pressing first. */
export const focusTasks = (c: Context, day = c.today) =>
  c.tasks
    .filter((t) => !t.done && ((t.due !== null && t.due <= day) || rankOf(t.priority, c.priorities) === 0))
    .sort((a, b) => compareTasks(a, b, 'smart', c.priorities));

export const eventRefs = (c: Context, day: DateKey, after?: string) =>
  eventsOn(c.events, day).filter((e) => !after || e.end >= after).map((e) => ({ id: e.id, date: day }));

export const remindersOn = (c: Context, day: DateKey) =>
  c.reminders.filter((r) => !r.done && occursOn({ date: r.date, repeat: r.repeat, until: null, skipped: [] } as unknown as CalendarEvent, day)).sort((a, b) => a.time.localeCompare(b.time));

export const routinesLeft = (c: Context, day = c.today) =>
  c.routines.filter((r) => isActive(r) && scheduledOn(r, day) && doneSteps(r, day).length < stepsOf(r).length);

/** One short paragraph for the Home screen. */
export function briefing(c: Context): string {
  const events = eventsOn(c.events, c.today).filter((e) => e.end >= c.time);
  const due = c.tasks.filter((t) => !t.done && t.due === c.today).length;
  const overdue = c.tasks.filter((t) => isOverdue(t, c.today)).length;
  const first = focusTasks(c)[0];
  const parts = [
    events.length ? `${count(events.length, 'event')} still ahead, next “${events[0].title}” at ${formatTime(events[0].start)}.` : 'Nothing else on your calendar today.',
    due || overdue ? `${count(due, 'task')} due today${overdue ? ` and ${overdue} overdue` : ''}.` : 'No tasks due.',
  ];
  if (first) parts.push(`Start with “${first.title}”.`);
  return parts.join(' ');
}

const weatherLine = (c: Context) => {
  const w = c.weather;
  // An old forecast would be misleading in a briefing.
  if (!w || toKey(new Date(w.fetchedAt)) !== c.today) return null;
  const d = w.days[0];
  return `Weather in ${w.place}: ${condition(d.code).label}, ${Math.round(d.min)}° to ${Math.round(d.max)}° (fetched ${formatTime(new Date(w.fetchedAt).toTimeString().slice(0, 5))}).`;
};

export function briefingReply(kind: BriefingKind, c: Context): Reply {
  const has = (s: BriefingSection) => c.settings.sections.includes(s);
  const lines: string[] = [];
  const blocks: Block[] = [];
  const events = (title: string, items: { id: string; date: DateKey }[]) => items.length && blocks.push({ type: 'events', title, items: items.slice(0, 10) });
  const tasks = (title: string, ids: string[]) => ids.length && blocks.push({ type: 'tasks', title, ids: ids.slice(0, 8) });

  if (kind === 'weekly') {
    const s = weekSummary(c.tasks, c.routines, c.events, c.today);
    lines.push(`Past 7 days: ${count(s.done, 'task')} completed, ${count(s.events, 'event')} on your calendar, routines ${s.routineDone} of ${s.routineScheduled}.`);
    lines.push(`${count(s.open, 'task')} still open.`);
    if (has('calendar')) events('Next 7 days', Array.from({ length: 7 }, (_, i) => eventRefs(c, addDays(c.today, i + 1))).flat());
    if (has('tasks')) tasks('Due in the next 7 days', c.tasks.filter((t) => !t.done && t.due && t.due <= addDays(c.today, 7)).sort((a, b) => compareTasks(a, b, 'smart', c.priorities)).map((t) => t.id));
  } else if (kind === 'evening') {
    const done = c.tasks.filter((t) => t.completedAt && toKey(new Date(t.completedAt)) === c.today);
    const routines = c.routines.filter((r) => r.doneOn.includes(c.today));
    lines.push(`Today you completed ${count(done.length, 'task')} and ${count(routines.length, 'routine')}.`);
    if (has('tasks')) tasks('Completed today', done.map((t) => t.id));
    if (has('tasks')) tasks('Still open for today', c.tasks.filter((t) => !t.done && t.due && t.due <= c.today).map((t) => t.id));
    if (has('upcoming')) events('Tomorrow', eventRefs(c, addDays(c.today, 1)));
  } else {
    lines.push(briefing(c));
    if (has('calendar')) events('Today', eventRefs(c, c.today, c.time));
    if (has('upcoming')) events('Coming up', [1, 2, 3].flatMap((i) => eventRefs(c, addDays(c.today, i))));
    if (has('priorities')) tasks('Suggested priorities', focusTasks(c).slice(0, 3).map((t) => t.id));
    if (has('tasks')) tasks('Due today or overdue', c.tasks.filter((t) => !t.done && t.due && t.due <= c.today).sort((a, b) => compareTasks(a, b, 'smart', c.priorities)).map((t) => t.id));
    if (has('routines')) {
      const left = routinesLeft(c);
      if (left.length) lines.push(`Routines left today: ${left.map((r) => `${r.title} (${doneSteps(r, c.today).length}/${stepsOf(r).length})`).join(', ')}.`);
    }
    if (has('weather')) {
      const w = weatherLine(c);
      if (w) lines.push(w);
    }
  }
  if (has('reminders')) {
    const day = kind === 'evening' ? addDays(c.today, 1) : c.today;
    const due = remindersOn(c, day);
    if (due.length) blocks.push({ type: 'links', title: `Reminders ${formatRelative(day, c.today).toLowerCase()}`, items: due.slice(0, 8).map((r) => ({ kind: 'reminder', id: r.id, title: r.title, hint: formatTime(r.time) })) });
  }
  const head = kind === 'morning' ? 'Your briefing' : kind === 'evening' ? 'Your evening recap' : 'Your weekly overview';
  return { text: `${head}\n${lines.join('\n')}`, blocks };
}
