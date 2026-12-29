/** A rule-based assistant that runs entirely on the device. It is not a language model. */
import { addDays, formatLong, formatRelative, formatTime, fromKey } from '../logic/dates';
import { parseWhen } from '../logic/parse';
import { eventsOn } from '../logic/recurrence';
import { doneSteps, isActive, scheduledOn, stepsOf } from '../logic/routines';
import { compareTasks, isOverdue, rankOf } from '../logic/tasks';
import type { Note, Task } from '../types';
import type { AssistantProvider, Context, Proposal, Reply } from './types';

const list = (lines: string[]) => lines.map((l) => `• ${l}`).join('\n');
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Open tasks worth doing on `day`, most pressing first. */
const focus = (c: Context, day = c.today) =>
  c.tasks
    .filter((t) => !t.done && ((t.due !== null && t.due <= day) || rankOf(t.priority, c.priorities) === 0))
    .sort((a, b) => compareTasks(a, b, 'smart', c.priorities));

/** Gaps of an hour or more between events, within 8 AM – 9 PM. */
export function freeTime(c: Context, day: string): [string, string][] {
  let at = Math.max(8 * 60, day === c.today ? minutes(c.time) : 0);
  const gaps: [string, string][] = [];
  for (const e of eventsOn(c.events, day)) {
    const start = minutes(e.start);
    if (start - at >= 60) gaps.push([clock(at), clock(Math.min(start, 21 * 60))]);
    at = Math.max(at, minutes(e.end));
  }
  if (21 * 60 - at >= 60) gaps.push([clock(at), '21:00']);
  return gaps.filter(([from, to]) => from < to);
}

export function briefing(c: Context): string {
  const events = eventsOn(c.events, c.today).filter((e) => e.end >= c.time);
  const due = c.tasks.filter((t) => !t.done && t.due === c.today).length;
  const overdue = c.tasks.filter((t) => isOverdue(t, c.today)).length;
  const first = focus(c)[0];
  const parts = [
    events.length ? `${count(events.length, 'event')} still ahead, next “${events[0].title}” at ${formatTime(events[0].start)}.` : 'Nothing else on your calendar today.',
    due || overdue ? `${count(due, 'task')} due today${overdue ? ` and ${overdue} overdue` : ''}.` : 'No tasks due.',
  ];
  if (first) parts.push(`Start with “${first.title}”.`);
  return parts.join(' ');
}

function summary(c: Context, day: string, days: number): string {
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(day, i);
    const lines = [
      ...eventsOn(c.events, d).map((e) => `${formatTime(e.start)} ${e.title}`),
      ...c.tasks.filter((t) => !t.done && t.due === d).map((t) => `Task: ${t.title}`),
    ];
    if (lines.length) out.push(`${formatRelative(d, c.today)}\n${list(lines)}`);
  }
  return out.join('\n\n') || 'Nothing is scheduled for that period.';
}

function plan(c: Context): Reply {
  const events = eventsOn(c.events, c.today).filter((e) => e.end >= c.time);
  const tasks = focus(c).slice(0, 5);
  const free = freeTime(c, c.today);
  const routines = c.routines.filter((r) => isActive(r) && scheduledOn(r, c.today) && doneSteps(r, c.today).length < stepsOf(r).length);
  const sections = [
    events.length && `Schedule\n${list(events.map((e) => `${formatTime(e.start)}–${formatTime(e.end)} ${e.title}`))}`,
    tasks.length && `Do in this order\n${list(tasks.map((t, i) => `${i + 1}. ${t.title}${isOverdue(t, c.today) ? ' (overdue)' : ''}`))}`,
    free.length && `Open time\n${list(free.map(([a, b]) => `${formatTime(a)} – ${formatTime(b)}`))}`,
    routines.length && `Routines left\n${list(routines.map((r) => r.title))}`,
  ].filter(Boolean);
  return { text: sections.join('\n\n') || 'Your day is clear. Add a task or event and ask again.', proposals: [] };
}

const CATEGORY_WORDS: Record<string, RegExp> = {
  School: /\b(homework|study|test|exam|quiz|essay|class|assignment|school|lesson|project report)\b/i,
  Work: /\b(meeting|report|client|invoice|email|deadline|shift|boss|presentation)\b/i,
  Health: /\b(gym|run|workout|doctor|dentist|medicine|walk|yoga)\b/i,
  Home: /\b(clean|laundry|dishes|trash|bins|cook|groceries|repair|water plants|vacuum)\b/i,
  Money: /\b(pay|bill|rent|bank|budget|tax)\b/i,
};

function organize(c: Context): Reply {
  const proposals: Proposal[] = [];
  const known = new Set(c.categories);
  for (const task of c.tasks.filter((t) => !t.done)) {
    const changes: Partial<Task> = {};
    const why: string[] = [];
    if (isOverdue(task, c.today)) { changes.due = c.today; why.push('move to today'); }
    if (!task.category) {
      const match = Object.entries(CATEGORY_WORDS).find(([, re]) => re.test(task.title));
      // Prefer the user's own categories; otherwise suggest the plain name.
      if (match) { changes.category = [...known].find((k) => k.toLowerCase() === match[0].toLowerCase()) ?? match[0]; why.push(`file under ${changes.category}`); }
    }
    const top = c.priorities[0];
    if (top && task.due && task.due <= addDays(c.today, 1) && rankOf(task.priority, c.priorities) > 0 && /\b(test|exam|deadline|due|pay|submit)\b/i.test(task.title)) {
      changes.priority = top.id;
      why.push(`raise to ${top.name}`);
    }
    if (why.length) proposals.push({ type: 'update', task: { ...task, ...changes }, why: `“${task.title}”: ${why.join(', ')}` });
  }
  return {
    text: proposals.length ? `I found ${count(proposals.length, 'tidy-up')}. Check them, then apply the ones you want.` : 'Your open tasks already look organized.',
    proposals: proposals.slice(0, 20),
  };
}

const TEMPLATES: [RegExp, string, string[]][] = [
  [/pack|trip|travel|holiday|vacation/i, 'Pack for the trip', ['Tickets and ID', 'Clothes', 'Toiletries', 'Chargers', 'Medication']],
  [/clean/i, 'Clean up', ['Clear surfaces', 'Dishes', 'Vacuum', 'Bathroom', 'Take out trash']],
  [/party|event/i, 'Plan the event', ['Pick a date', 'Guest list', 'Send invitations', 'Food and drinks', 'Set up']],
  [/move|moving/i, 'Move house', ['Book transport', 'Boxes and tape', 'Change address', 'Pack room by room', 'Meter readings']],
  [/morning/i, 'Morning checklist', ['Water', 'Breakfast', 'Check calendar', 'Pack bag']],
];

function checklist(message: string): Reply {
  const [head, items] = message.split(/:(.+)/s);
  let title = '';
  let steps: string[] = [];
  if (items) {
    title = head.replace(/^.*?(?:checklist|list)\s*(?:for)?\s*/i, '').trim() || 'Checklist';
    steps = items.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
  } else {
    const found = TEMPLATES.find(([re]) => re.test(message));
    if (found) [, title, steps] = found;
  }
  if (!steps.length) return { text: 'Tell me the items after a colon, like “checklist for camping: tent, torch, water”. I have starters for packing, cleaning, parties, moving and mornings.', proposals: [] };
  title = title[0].toUpperCase() + title.slice(1);
  return { text: `Here’s a checklist you can add as a task:\n${list(steps)}`, proposals: [{ type: 'create', title, due: null, subtasks: steps.slice(0, 100), why: `Add “${title}” with ${count(steps.length, 'step')}` }] };
}

function study(message: string, c: Context): Reply {
  const when = parseWhen(message, new Date(fromKey(c.today).setHours(Number(c.time.slice(0, 2)), Number(c.time.slice(3)))));
  const subject = when.title.replace(/^.*?\b(study help|study plan|study|revise|revision)\b\s*(for)?\s*/i, '').replace(/\b(test|exam|quiz)\b/i, '').replace(/^(my|a|an|the)\s+/i, '').trim();
  if (!subject || !when.date || when.date <= c.today) {
    return { text: 'Tell me the subject and when the test is, like “study for Spanish test on Friday”.', proposals: [] };
  }
  const sessions: string[] = [];
  const stages = ['Gather notes and list the topics', 'Learn the hardest topics', 'Practice questions', 'Review weak spots', 'Quick recap and sleep early'];
  let daysLeft = 0;
  while (addDays(c.today, daysLeft) < when.date && daysLeft < 30) daysLeft++;
  const used = Math.min(stages.length, daysLeft);
  for (let i = 0; i < used; i++) {
    const stage = used === 1 ? stages[2] : stages[Math.round((i * (stages.length - 1)) / (used - 1))];
    sessions.push(`${formatLong(addDays(c.today, i))}: ${stage}`);
  }
  const title = `Study for ${subject} test`;
  return { text: `${count(daysLeft, 'day')} until the test.\n${list(sessions)}`, proposals: [{ type: 'create', title, due: when.date, subtasks: sessions, why: `Add “${title}” due ${formatLong(when.date)}` }] };
}

/** Picks out key lines; it doesn't rewrite or interpret anything. */
export function summarizeNote(note: Note): string {
  const lines = note.body.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return `“${note.title}” has no text yet.`;
  const bullets = lines.filter((l) => /^([-*•]|\d+[.)])\s/.test(l));
  const picked = bullets.length ? bullets.slice(0, 6).map((l) => l.replace(/^([-*•]|\d+[.)])\s/, '')) : lines.join(' ').split(/(?<=[.!?])\s+/).slice(0, 3);
  const words = note.body.split(/\s+/).filter(Boolean).length;
  return `Key lines from “${note.title || 'Untitled'}” (${count(words, 'word')}):\n${list(picked)}`;
}

const HELP = 'I work from rules on your device, so I understand a few things well:\n• Plan my day\n• Summarize today, tomorrow or this week\n• What’s overdue?\n• Organize my tasks\n• Checklist for packing\n• Study for Spanish test on Friday\n• Summarize note Project Ideas';

export function answer(message: string, c: Context): Reply {
  const m = message.trim().toLowerCase();
  const say = (text: string): Reply => ({ text, proposals: [] });
  if (/checklist|^list for/.test(m)) return checklist(message.trim());
  if (/study|revis/.test(m)) return study(message.trim(), c);
  if (/organi[sz]e|tidy|sort (my )?tasks|clean up (my )?tasks/.test(m)) return organize(c);
  if (/summar/.test(m) && /note|this/.test(m) && !/week/.test(m)) {
    const wanted = m.replace(/^.*?note\s*/, '').trim();
    const notes = [...c.notes].sort((a, b) => b.updatedAt - a.updatedAt);
    const note = /note\s+\S/.test(m) ? notes.find((n) => n.title.toLowerCase().includes(wanted)) : notes[0];
    return say(note ? summarizeNote(note) : 'I couldn’t find that note.');
  }
  if (/overdue|behind|late/.test(m)) {
    const late = c.tasks.filter((t) => isOverdue(t, c.today)).sort((a, b) => compareTasks(a, b, 'smart', c.priorities));
    return say(late.length ? `${count(late.length, 'overdue task')}:\n${list(late.map((t) => `${t.title} (due ${formatRelative(t.due!, c.today)})`))}` : 'Nothing is overdue.');
  }
  if (/week/.test(m)) return say(summary(c, c.today, 7));
  if (/tomorrow/.test(m)) return say(summary(c, addDays(c.today, 1), 1));
  if (/plan/.test(m)) return plan(c);
  if (/today|schedule|summar|agenda/.test(m)) return say(`${briefing(c)}\n\n${summary(c, c.today, 1)}`);
  return say(HELP);
}

export const localProvider: AssistantProvider = {
  name: 'On-device assistant',
  disclosure: 'Rule-based and private: it runs on your device, sends nothing anywhere and costs nothing. It is not an AI language model.',
  respond: async (message, context) => answer(message, context),
};
