/**
 * A rule-based assistant that runs entirely on the device. It is not a language model.
 *
 * Only the first line of what the user types (up to a colon) decides what happens. Anything after
 * that, and anything stored in notes or lists, is treated as content and never as an instruction.
 */
import { addDays, formatLong, formatRelative, formatTime, fromKey } from '../logic/dates';
import { parseWhen } from '../logic/parse';
import { nextEvent } from '../logic/recurrence';
import { doneSteps, isActive, scheduledOn, stepsOf } from '../logic/routines';
import { buildIndex, search } from '../logic/search';
import { compareTasks, isOverdue, rankOf } from '../logic/tasks';
import { condition } from '../logic/weather';
import type { BriefingKind, DateKey, Note, Task } from '../types';
import { briefingReply, bullets, count, eventRefs, focusTasks, remindersOn } from './briefing';
import { match } from './match';
import { categoryOf, CHECKLISTS, groupByTopic, keyLines, projectSteps, ROUTINE_TEMPLATES, splitItems } from './organize';
import { commitments, conflicts, freeGaps, planDay, toMinutes, toTime } from './schedule';
import type { Action, Awaiting, Block, Context, Draft, Reply } from './types';

export const HELP_EXAMPLES = ['What’s happening today?', 'Plan my day', 'Create a task to finish my project tomorrow', 'Remind me to call the dentist on Friday', 'Find my shopping list', 'Make me a morning routine'];

const say = (text: string, ...blocks: Block[]): Reply => ({ text, blocks });
const ask = (text: string, awaiting: Awaiting): Reply => ({ text, blocks: [], awaiting });
const unsupported = (): Reply => ({
  text: `I don’t understand that one. I follow set commands on your device rather than chatting freely. Try:\n${bullets(HELP_EXAMPLES)}`,
  blocks: [],
  unsupported: true,
});

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nowDate = (c: Context) => new Date(fromKey(c.today).setHours(Number(c.time.slice(0, 2)), Number(c.time.slice(3))));
const when = (text: string, c: Context) => parseWhen(text, nowDate(c));

export interface Ids {
  next: () => string;
}
let counter = 0;
const defaultIds: Ids = { next: () => `a${Date.now().toString(36)}${(++counter).toString(36)}${Math.random().toString(36).slice(2, 6)}` };

// ---------------------------------------------------------------- previews

export function describe(d: Draft, c: Context): string {
  const day = (x: DateKey) => formatRelative(x, c.today);
  switch (d.kind) {
    case 'task': {
      const level = c.priorities.find((p) => p.id === d.priority)?.name;
      return [`Task: ${d.title}`, d.due && `Due ${day(d.due)}`, d.remindAt && `Reminder ${formatTime(d.remindAt)}`, level && `${level} priority`, d.category, d.description, d.subtasks.length && count(d.subtasks.length, 'step')].filter(Boolean).join('\n');
    }
    case 'reminder':
      return `Reminder: ${d.title}\n${day(d.date)} at ${formatTime(d.time)}${d.repeat === 'none' ? '' : `, repeats ${d.repeat}`}`;
    case 'event':
      return `Event: ${d.title}\n${day(d.date)}, ${formatTime(d.start)} – ${formatTime(d.end)}`;
    case 'note':
      return `Note: ${d.title}`;
    case 'list':
      return `New list: ${d.title}${d.items.length ? `\n${d.items.join(', ')}` : ''}`;
    case 'listItems':
      return `Add to “${d.title}”: ${d.items.join(', ')}`;
    case 'routine':
      return `${d.title}${d.time ? ` at ${formatTime(d.time)}` : ''}\n${bullets(d.steps)}`;
    case 'project':
      return `Project: ${d.title}\n${bullets(d.tasks)}`;
  }
}

export const proposeCreate = (d: Draft, c: Context, ids: Ids = defaultIds): Block => ({ type: 'action', action: { type: 'create', id: ids.next(), draft: d }, label: describe(d, c), state: 'proposed' });

const preview = (d: Draft, c: Context, question: string) => say(question, proposeCreate(d, c));

// ---------------------------------------------------------------- creating

const priorityIn = (text: string, c: Context) => {
  const named = c.priorities.find((p) => new RegExp(`\\b${p.name}[ -]priority\\b|\\bpriority:? ${p.name}\\b`, 'i').test(text));
  if (named) return { id: named.id, rest: text.replace(new RegExp(`,?\\s*(?:with )?(?:\\b${named.name}[ -]priority\\b|\\bpriority:? ${named.name}\\b)`, 'i'), '') };
  const urgent = /,?\s*\b(urgent|important)\b/i;
  if (urgent.test(text)) return { id: c.priorities[0].id, rest: text.replace(urgent, '') };
  return { id: c.priorities[Math.floor(c.priorities.length / 2)].id, rest: text };
};

const categoryIn = (text: string, c: Context) => {
  for (const name of c.categories) {
    const re = new RegExp(`,?\\s*(?:(?:in|under) (?:the )?${name}(?: category)?|category:? ${name})\\b`, 'i');
    if (re.test(text)) return { name, rest: text.replace(re, '') };
  }
  return { name: '', rest: text };
};

const tidy = (s: string) => cap(s.replace(/\s+/g, ' ').replace(/^(to|that|called|named|titled)\s+/i, '').replace(/(^|[\s,]+)(for|on|by|at|due|to)$/i, '').replace(/^["“]|["”.!]$/g, '').trim());

function taskDraft(raw: string, c: Context): Extract<Draft, { kind: 'task' }> {
  const [main, ...extra] = raw.split(/\s+(?:-|—)\s+|\bdescription:\s*|\bnote that\s+/i);
  const remind = /\b(?:with a reminder|and remind me)\b/i.test(main);
  const p = priorityIn(main.replace(/\b(?:with a reminder|and remind me)\b/i, ''), c);
  const k = categoryIn(p.rest, c);
  const w = when(k.rest, c);
  const rest = w.date || w.time ? w.title : k.rest;
  const title = tidy(/^\s*(?:for|on|by|due)?\s*$/i.test(rest) || tidy(rest).toLowerCase() === tidy(k.rest).toLowerCase() && (w.date || w.time) ? '' : rest);
  const guess = categoryOf(title);
  return {
    kind: 'task', title, description: extra.join(' ').trim(), due: w.date, remindAt: w.time ?? (remind && w.date ? '09:00' : null),
    category: k.name || c.categories.find((x) => x === guess) || '', priority: p.id, subtasks: [],
  };
}

const offerTask = (d: Extract<Draft, { kind: 'task' }>, c: Context): Reply =>
  d.title ? preview(d, c, 'Should I create this task?') : ask('What should the task be called?', { need: 'title', draft: d });

function reminderReply(raw: string, c: Context): Reply {
  const repeat = /\bevery day\b|\bdaily\b/i.test(raw) ? 'daily' : /\bevery week\b|\bweekly\b/i.test(raw) ? 'weekly' : /\bevery month\b|\bmonthly\b/i.test(raw) ? 'monthly' : 'none';
  const w = when(raw.replace(/\b(every (day|week|month)|daily|weekly|monthly)\b/i, ''), c);
  const title = tidy(w.title === raw.trim() && (w.date || w.time) ? '' : w.title);
  const time = w.time ?? '09:00';
  const date = w.date ?? (time > c.time ? c.today : addDays(c.today, 1));
  const draft: Draft = { kind: 'reminder', title, date, time, repeat };
  if (!title) return ask('What should I remind you about?', { need: 'title', draft });
  return preview(draft, c, w.date || w.time ? (w.time ? 'Should I set this reminder?' : 'No time given, so I suggest 9:00 AM. Should I set it?') : `No day or time given, so I suggest ${formatRelative(date, c.today)} at 9:00 AM. You can edit it.`);
}

function eventReply(raw: string, c: Context): Reply {
  const length = raw.match(/\bfor (\d+(?:\.\d+)?) ?(hours?|hrs?|minutes?|mins?)\b/i);
  const minutes = length ? Math.round(Number(length[1]) * (/^h/i.test(length[2]) ? 60 : 1)) : 60;
  const w = when(length ? raw.replace(length[0], '') : raw, c);
  const title = tidy(w.title);
  const start = w.time ?? '09:00';
  const draft: Draft = { kind: 'event', title, date: w.date ?? c.today, start, end: toTime(Math.min(1439, toMinutes(start) + Math.max(5, minutes))) };
  if (!title) return ask('What’s the event called?', { need: 'title', draft });
  if (!w.date) return ask(`Which day is “${title}”?`, { need: 'date', draft });
  if (!w.time) return ask(`What time does “${title}” start?`, { need: 'time', draft });
  const clash = commitments(c, draft.date).filter((b) => b.start < draft.end && draft.start < b.end);
  return preview(draft, c, clash.length ? `Heads up: this overlaps “${clash[0].title}”. Add it anyway?` : 'Would you like to add this to your calendar?');
}

/** "add X to my shopping list" */
function listAdd(rawItems: string, name: string, c: Context, ids: Ids): Reply {
  const items = rawItems.includes(',') ? splitItems(rawItems) : [tidy(rawItems)];
  const wanted = name.trim();
  const found = wanted ? match(wanted, c.lists) : c.lists;
  if (!found.length) {
    const title = cap(wanted || 'My list');
    return preview({ kind: 'list', title, items }, c, `You don’t have a “${title}” list yet. Create it with these items?`);
  }
  if (found.length > 1) {
    return say('Which list did you mean?', { type: 'choices', options: found.slice(0, 6).map((l) => ({ label: l.title, action: { type: 'create', id: ids.next(), draft: { kind: 'listItems', listId: l.id, title: l.title, items } } })) });
  }
  const list = found[0];
  if (list.ownerId !== c.uid && list.roles[c.uid] !== 'editor') return say(`You can view “${list.title}” but not change it. Ask its owner for edit access.`);
  return preview({ kind: 'listItems', listId: list.id, title: list.title, items }, c, list.members.length > 1 ? 'Others can see this list. Add it?' : 'Add this to your list?');
}

function routineReply(text: string, c: Context): Reply {
  const key = Object.keys(ROUTINE_TEMPLATES).find((k) => new RegExp(`\\b${k}`, 'i').test(text));
  if (!key) {
    return say('Which kind of routine?', { type: 'choices', options: Object.keys(ROUTINE_TEMPLATES).map((k) => ({ label: cap(k), say: `make me a ${k} routine` })) });
  }
  const t = ROUTINE_TEMPLATES[key];
  return preview({ kind: 'routine', title: t.title, steps: t.steps, time: t.time, days: t.days }, c, 'Here’s a template. Add it to your routines? You can change the steps afterwards.');
}

function projectReply(name: string, c: Context): Reply {
  const title = tidy(name.replace(/^(a|an|the|my|this)\s+/i, ''));
  if (!title || /^project$/i.test(title)) return ask('What’s the project?', { need: 'project', draft: { kind: 'project', title: '', tasks: [] } });
  return preview({ kind: 'project', title, tasks: projectSteps(title) }, c, 'I split it using a standard template (not AI). Create the project and its tasks?');
}

function checklistBlock(title: string, items: string[], ids: Ids): Block {
  return { type: 'checklist', id: ids.next(), title, items: items.map((t, i) => ({ id: String(i), title: t, done: false })) };
}

// ---------------------------------------------------------------- organizing

const LOCAL = 'Done with simple text rules on your device, not an AI model.';

function organizeContent(head: string, body: string, ids: Ids): Reply | null {
  if (/check ?list|to-?do|\beasier\b|simpl|clean.*list|bullet/.test(head)) {
    const items = splitItems(body);
    if (!items.length) return null;
    const named = head.match(/(?:check ?list|list)\s+for\s+(.+)/)?.[1];
    return say(`Here’s your checklist. ${LOCAL}`, checklistBlock(named ? cap(named.trim()) : 'Checklist', items, ids));
  }
  if (/\b(organi[sz]e|sort|group|categori[sz]e|tidy)\b/.test(head)) {
    const items = splitItems(body);
    if (!items.length) return null;
    return say(`Grouped by keywords. ${LOCAL}`, { type: 'groups', title: 'Grouped', groups: groupByTopic(items) });
  }
  if (/summar|key (points|lines)/.test(head)) return say(`Key lines, picked from your text (nothing rewritten):\n${bullets(keyLines(body))}`);
  if (/split|break/.test(head)) {
    const items = splitItems(body);
    return items.length ? say(`Split into steps. ${LOCAL}`, checklistBlock('Steps', items, ids)) : null;
  }
  return null;
}

function organizeNotes(c: Context): Reply {
  if (!c.notes.length) return say('You don’t have any notes yet.');
  const byTopic = new Map<string, Note[]>();
  for (const n of c.notes) {
    const name = n.folder || categoryOf(`${n.title} ${n.body.slice(0, 500)}`) || 'Other';
    byTopic.set(name, [...(byTopic.get(name) ?? []), n]);
  }
  return say(`Here are your notes by folder, or by keywords where a note has no folder. Nothing was moved. ${LOCAL}`, {
    type: 'groups', title: 'Notes by category', groups: [...byTopic].map(([name, list]) => ({ name, items: list.slice(0, 20).map((n) => n.title || 'Untitled') })),
  });
}

/** Suggested tidy-ups to existing tasks; each one needs its own approval. */
function tidyTasks(c: Context): Reply {
  const blocks: Block[] = [];
  for (const t of c.tasks.filter((x) => !x.done)) {
    const patch: Extract<Action, { type: 'task' }>['patch'] = {};
    const why: string[] = [];
    if (isOverdue(t, c.today)) { patch.due = c.today; why.push('move to today'); }
    if (!t.category) {
      const guess = categoryOf(t.title);
      if (guess) { patch.category = c.categories.find((k) => k.toLowerCase() === guess.toLowerCase()) ?? guess; why.push(`file under ${patch.category}`); }
    }
    const top = c.priorities[0];
    if (t.due && t.due <= addDays(c.today, 1) && rankOf(t.priority, c.priorities) > 0 && /\b(test|exam|deadline|due|pay|submit)\b/i.test(t.title)) {
      patch.priority = top.id;
      why.push(`raise to ${top.name}`);
    }
    if (why.length) blocks.push({ type: 'action', action: { type: 'task', id: t.id, patch }, label: `“${t.title}”: ${why.join(', ')}`, state: 'proposed' });
    if (blocks.length === 15) break;
  }
  return blocks.length ? { text: `I found ${count(blocks.length, 'tidy-up')}. Approve the ones you want.`, blocks } : say('Your open tasks already look organized.');
}

// ---------------------------------------------------------------- planning

export function planBlock(c: Context, date: DateKey, options: { from?: string; to?: string; variant?: number; focus?: string | null }, ids: Ids = defaultIds) {
  const p = planDay(c, date, options);
  return { type: 'plan' as const, id: ids.next(), date, from: p.from, to: p.to, slots: p.slots, skipped: p.skipped, variant: options.variant ?? 0, focus: options.focus ?? null, state: 'proposed' as const };
}

function planReply(text: string, c: Context, ids: Ids): Reply {
  const w = when(text, c);
  const room = text.match(/(?:make|find) (?:room|time) (?:for|to) (.+)/i)?.[1];
  const focus = room ? cap(when(room.replace(/\bthis (morning|afternoon|evening|weekend)\b/i, ''), c).title.replace(/[.!?]$/, '')) : null;
  const span = /\bmorning\b/.test(text) ? { from: c.settings.dayStart, to: '12:00' } : /\bafternoon\b/.test(text) ? { from: '12:00', to: '17:00' } : /\b(evening|tonight)\b/.test(text) ? { from: '17:00', to: c.settings.dayEnd } : {};

  let dates = [w.date ?? c.today];
  const wholeWeek = /\bweek\b/.test(text);
  if (!c.plus && (wholeWeek || /\bweekend\b/.test(text))) {
    return say(`Planning a whole ${wholeWeek ? 'week' : 'weekend'} at once is part of DAYFLOW Plus. I can still plan it one day at a time: try “Plan my day” or “Help me plan tomorrow”.`, { type: 'upgrade', feature: 'scheduling' });
  }
  if (wholeWeek) dates = Array.from({ length: 7 }, (_, i) => addDays(c.today, /next week/.test(text) ? i + 7 : i));
  if (/\bweekend\b/.test(text)) {
    const day = fromKey(c.today).getDay();
    const saturday = day === 0 ? addDays(c.today, -1) : addDays(c.today, 6 - day);
    dates = [saturday, addDays(saturday, 1)].filter((d) => d >= c.today);
  }
  const used = new Set<string>();
  let blocks: Block[] = dates.map((date) => {
    const p = planDay(c, date, { ...span, focus: date === dates[0] ? focus : null, exclude: used });
    p.slots.forEach((s) => s.taskId && used.add(s.taskId));
    return { type: 'plan', id: ids.next(), date, from: p.from, to: p.to, slots: p.slots, skipped: p.skipped, variant: 0, focus: date === dates[0] ? focus : null, state: 'proposed' };
  });
  // Across a week, leave out days with nothing to suggest.
  if (wholeWeek) blocks = blocks.filter((b) => b.type === 'plan' && b.slots.length);
  const planned = blocks.some((b) => b.type === 'plan' && b.slots.length);
  const clash = dates.flatMap((d) => conflicts([], commitments(c, d)));
  const note = clash.length ? `\nAlready on your calendar: ${clash.slice(0, 3).join('; ')}.` : '';
  return {
    text: planned
      ? `Here’s a suggested plan. Nothing changes until you accept, and your existing events stay where they are.${note}`
      : `I couldn’t fit anything in: there are no open tasks, or no free time in those hours.${note}`,
    blocks,
  };
}

function study(text: string, c: Context, ids: Ids): Reply {
  const w = when(text, c);
  const subject = w.title.replace(/^.*?\b(study help|study plan|study|revise|revision)\b\s*(for)?\s*/i, '').replace(/\b(test|exam|quiz)\b/i, '').replace(/^(my|a|an|the)\s+/i, '').trim();
  if (!subject || !w.date || w.date <= c.today) return say('Tell me the subject and when the test is, like “study for Spanish test on Friday”.');
  const stages = ['Gather notes and list the topics', 'Learn the hardest topics', 'Practice questions', 'Review weak spots', 'Quick recap and sleep early'];
  let days = 0;
  while (addDays(c.today, days) < w.date && days < 30) days++;
  const used = Math.min(stages.length, days);
  const sessions = Array.from({ length: used }, (_, i) => `${formatLong(addDays(c.today, i))}: ${used === 1 ? stages[2] : stages[Math.round((i * (stages.length - 1)) / (used - 1))]}`);
  return say(`${count(days, 'day')} until the test.`, proposeCreate({ kind: 'task', title: `Study for ${subject} test`, description: '', due: w.date, remindAt: null, category: c.categories.find((x) => x === 'School') ?? '', priority: c.priorities[0].id, subtasks: sessions }, c, ids));
}

// ---------------------------------------------------------------- viewing

const open = (c: Context) => c.tasks.filter((t) => !t.done).sort((a, b) => compareTasks(a, b, 'smart', c.priorities));
const taskBlock = (title: string, tasks: Task[]): Block => ({ type: 'tasks', title, ids: tasks.slice(0, 12).map((t) => t.id) });

function dayView(c: Context, date: DateKey): Reply {
  const events = eventRefs(c, date);
  const tasks = open(c).filter((t) => t.due && (date === c.today ? t.due <= date : t.due === date));
  const reminders = remindersOn(c, date);
  const name = formatRelative(date, c.today);
  const word = ['Today', 'Tomorrow'].includes(name) ? name.toLowerCase() : `on ${name}`;
  const blocks: Block[] = [];
  if (events.length) blocks.push({ type: 'events', title: 'Calendar', items: events });
  if (tasks.length) blocks.push(taskBlock('Tasks', tasks));
  if (reminders.length) blocks.push({ type: 'links', title: 'Reminders', items: reminders.map((r) => ({ kind: 'reminder', id: r.id, title: r.title, hint: formatTime(r.time) })) });
  const summary = [events.length && count(events.length, 'event'), tasks.length && count(tasks.length, 'task'), reminders.length && count(reminders.length, 'reminder')].filter(Boolean).join(', ');
  return { text: summary ? `Here’s what’s on ${word === `on ${name}` ? name : word}: ${summary}.` : `Nothing is scheduled ${word}.`, blocks };
}

function routinesView(c: Context): Reply {
  const today = c.routines.filter((r) => isActive(r) && scheduledOn(r, c.today));
  if (!today.length) return say(c.routines.length ? 'No routines are scheduled today.' : 'You don’t have any routines yet. Say “make me a morning routine” to start one.');
  return say(
    `Today’s routines:\n${bullets(today.map((r) => `${r.title}: ${doneSteps(r, c.today).length} of ${stepsOf(r).length} steps done`))}`,
    { type: 'links', title: 'Open', items: today.map((r) => ({ kind: 'routine', id: r.id, title: r.title, hint: '' })) },
  );
}

const indexOf = (c: Context) => buildIndex({ tasks: c.tasks, notes: c.notes, events: c.events, routines: c.routines, lists: c.lists, projects: c.projects });

function findReply(phrase: string, c: Context): Reply {
  const kind = /\bnotes?\b/.test(phrase) ? 'note' : /\bevents?\b|\bcalendar\b/.test(phrase) ? 'event' : /\blists?\b/.test(phrase) ? 'list' : /\broutines?\b/.test(phrase) ? 'routine' : /\btasks?\b/.test(phrase) ? 'task' : /\bprojects?\b/.test(phrase) ? 'project' : null;
  const query = phrase.replace(/\b(the|my|a|an|on|in|about|called|named|for|notes?|events?|calendar|lists?|routines?|tasks?|projects?|something|anything)\b/g, ' ').replace(/[?.!]/g, '').trim();
  const index = indexOf(c);
  const hits = query ? search(index, query, kind, 8) : index.filter((e) => !kind || e.kind === kind).sort((a, b) => b.at - a.at).slice(0, 8);
  if (!query && !kind) return say('What should I look for? For example “find my shopping list” or “find dentist on my calendar”.');
  if (!hits.length) return say(`I couldn’t find anything matching “${query || kind}” in your saved items.`);
  return say(`Found ${count(hits.length, 'match').replace('matchs', 'matches')}:`, { type: 'links', title: 'Results', items: hits.map((h) => ({ kind: h.kind, id: h.id, title: h.title, hint: h.kind })) });
}

// ---------------------------------------------------------------- changing and deleting

interface Candidate { title: string; id: string; target: Extract<Action, { type: 'delete' }>['target']; listId?: string; hint: string }

function candidates(c: Context, only: string | null): Candidate[] {
  const all: Candidate[] = [
    ...c.tasks.map((t) => ({ title: t.title, id: t.id, target: 'task' as const, hint: t.due ? `task, ${formatRelative(t.due, c.today)}` : 'task' })),
    ...c.events.map((e) => ({ title: e.title, id: e.id, target: 'event' as const, hint: `event, ${formatRelative(e.date, c.today)}${e.repeat === 'none' ? '' : `, repeats ${e.repeat}`}` })),
    ...c.notes.map((n) => ({ title: n.title || n.body.slice(0, 60), id: n.id, target: 'note' as const, hint: 'note' })),
    ...c.reminders.map((r) => ({ title: r.title, id: r.id, target: 'reminder' as const, hint: 'reminder' })),
    ...c.routines.map((r) => ({ title: r.title, id: r.id, target: 'routine' as const, hint: 'routine' })),
    ...c.lists.map((l) => ({ title: l.title, id: l.id, target: 'list' as const, hint: 'list' })),
    ...c.lists.flatMap((l) => Object.entries(l.items ?? {}).map(([id, i]) => ({ title: i.title, id, listId: l.id, target: 'listItem' as const, hint: `item on ${l.title}` }))),
  ];
  return only ? all.filter((x) => x.target === only) : all;
}

function deleteReply(phrase: string, c: Context): Reply {
  if (/\b(completed|done|finished) tasks\b/.test(phrase)) {
    const done = c.tasks.filter((t) => t.done);
    if (!done.length) return say('There are no completed tasks to clear.');
    return say('This can’t be undone.', { type: 'action', action: { type: 'clearDone', ids: done.map((t) => t.id) }, label: `Delete ${count(done.length, 'completed task')}`, state: 'proposed' });
  }
  if (/\b(all|everything|every)\b/.test(phrase)) return say('I won’t delete things in bulk. Name one item, or say “delete completed tasks”. To erase everything, use Settings → Privacy & data.');
  if (/\b(conversation|chat|history)\b/.test(phrase)) return say('Use the trash button at the top of this conversation, or Settings → Assistant to delete all history.');
  const only = phrase.match(/\b(task|event|note|reminder|routine|list)\b(?!.*\bfrom\b)/)?.[1] ?? null;
  const item = phrase.match(/^(.+?) from (?:my |the )?(.+?)(?: list)?$/);
  let found: Candidate[];
  if (item) {
    const lists = match(item[2], c.lists).map((l) => l.id);
    found = match(item[1], candidates(c, 'listItem').filter((x) => lists.includes(x.listId!)));
  } else found = match(phrase, candidates(c, only));
  if (!phrase.replace(/\b(it|that|this|them)\b/g, '').trim()) return say('Which item should I delete? Tell me its name.');
  if (!found.length) return say(`I couldn’t find “${phrase}” to delete.`);
  const action = (x: Candidate): Action => ({ type: 'delete', target: x.target, id: x.id, title: x.title, listId: x.listId });
  if (found.length > 1) return say('More than one item matches. Which one?', { type: 'choices', options: found.slice(0, 8).map((x) => ({ label: `${x.title} (${x.hint})`, action: action(x) })) });
  const x = found[0];
  const series = x.target === 'event' && c.events.find((e) => e.id === x.id)?.repeat !== 'none';
  return say(`Are you sure you want to delete this ${x.target === 'listItem' ? 'item' : x.target}?${series ? ' It repeats, so every date goes. To remove one date, open it from the calendar.' : ''}`, {
    type: 'action', action: action(x), label: `Delete “${x.title}” (${x.hint})`, state: 'proposed',
  });
}

/** Picks one task or asks which; `make` builds the change for the chosen one. */
function onTask(phrase: string, c: Context, pool: Task[], make: (t: Task) => { patch: Extract<Action, { type: 'task' }>['patch']; label: string }): Reply | null {
  const found = match(phrase, pool);
  if (!found.length) return null;
  const action = (t: Task): Action => ({ type: 'task', id: t.id, patch: make(t).patch });
  if (found.length > 1) return say('More than one task matches. Which one?', { type: 'choices', options: found.slice(0, 8).map((t) => ({ label: `${t.title}${t.due ? ` (${formatRelative(t.due, c.today)})` : ''}`, action: action(t) })) });
  return say('Should I make this change?', { type: 'action', action: action(found[0]), label: make(found[0]).label, state: 'proposed' });
}

function modifyReply(text: string, c: Context): Reply | null {
  let m = text.match(/^(?:mark|check off|tick off|complete|finish) (.+?)(?: (?:as )?(?:done|complete|completed|finished))?[.!]?$/i);
  if (m) return onTask(m[1], c, c.tasks.filter((t) => !t.done), (t) => ({ patch: { done: true }, label: `Mark “${t.title}” as done` })) ?? say(`I couldn’t find an open task matching “${m[1]}”.`);
  m = text.match(/^(?:reopen|uncheck|un-?complete) (.+?)[.!]?$/i);
  if (m) return onTask(m[1], c, c.tasks.filter((t) => t.done), (t) => ({ patch: { done: false }, label: `Reopen “${t.title}”` })) ?? say(`I couldn’t find a completed task matching “${m[1]}”.`);

  m = text.match(/^(?:rename) (.+?) to (.+?)[.!]?$/i);
  if (m) {
    const [, from, to] = m;
    return onTask(from, c, c.tasks, (t) => ({ patch: { title: tidy(to) }, label: `Rename “${t.title}” to “${tidy(to)}”` })) ?? say(`I can rename tasks, and I couldn’t find one matching “${from}”.`);
  }
  m = text.match(/^(?:make|set|change|mark) (?:the priority of )?(.+?) (?:to |as )?(\w+)[ -]priority$/i) ?? text.match(/^(?:set|change) (?:the )?priority (?:of|for) (.+?) to (\w+)$/i);
  if (m) {
    const level = c.priorities.find((p) => p.name.toLowerCase() === m![2].toLowerCase());
    if (!level) return say(`Your priority levels are ${c.priorities.map((p) => p.name).join(', ')}.`);
    return onTask(m[1], c, c.tasks, (t) => ({ patch: { priority: level.id }, label: `Set “${t.title}” to ${level.name} priority` })) ?? say(`I couldn’t find a task matching “${m[1]}”.`);
  }
  m = text.match(/^(?:move|reschedule|postpone|push|change|shift) (.+?)(?: (?:to|until|till) (.+))?$/i);
  if (m) {
    const [, what, toText] = m;
    const w = toText ? when(toText.replace(/^(\d{1,2}(:\d{2})? ?(am|pm))$/i, 'at $1'), c) : null;
    if (!w || (!w.date && !w.time)) return say(`When should I move “${what}” to? Say something like “move ${what} to Friday at 4pm”.`);
    const events = match(what, c.events);
    const tasks = match(what, c.tasks.filter((t) => !t.done));
    const move = (kind: 'task' | 'event', id: string): { action: Action; label: string; title: string } => {
      if (kind === 'task') {
        const t = c.tasks.find((x) => x.id === id)!;
        const due = w.date ?? t.due ?? c.today;
        return { title: t.title, action: { type: 'task', id, patch: { due, ...(w.time ? { remindAt: w.time } : {}) } }, label: `Move task “${t.title}” to ${formatRelative(due, c.today)}${w.time ? `, ${formatTime(w.time)}` : ''}` };
      }
      const e = c.events.find((x) => x.id === id)!;
      // A time-only change keeps the date; "14:00 tomorrow" style guesses don't apply to it.
      const date = w.date && !(w.time && !/today|tomorrow|day|next|\d+(st|nd|rd|th)|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i.test(toText!)) ? w.date : e.date;
      const start = w.time ?? e.start;
      const end = toTime(Math.min(1439, toMinutes(start) + toMinutes(e.end) - toMinutes(e.start)));
      return { title: e.title, action: { type: 'event', id, patch: { date, start, end } }, label: `Move event “${e.title}” to ${formatRelative(date, c.today)}, ${formatTime(start)}${e.repeat === 'none' ? '' : ' (moves the whole series)'}` };
    };
    const all = [...events.map((e) => move('event', e.id)), ...tasks.map((t) => move('task', t.id))];
    if (!all.length) return say(`I couldn’t find “${what}” in your calendar or open tasks.`);
    if (all.length > 1) return say('More than one item matches. Which one?', { type: 'choices', options: all.slice(0, 8).map((x) => ({ label: x.label, action: x.action })) });
    return say('This changes your schedule. Should I go ahead?', { type: 'action', action: all[0].action, label: all[0].label, state: 'proposed' });
  }
  return null;
}

// ---------------------------------------------------------------- answering a follow-up

function followUp(text: string, awaiting: Awaiting, c: Context): Reply | null {
  if (/^(cancel|never ?mind|stop|no|forget it)\b/i.test(text)) return say('Okay, cancelled. Nothing was changed.');
  // A new command or question takes over from the pending one.
  if (/\?$|^(what|how|show|find|plan|delete|remove|create|add|remind|summar)/i.test(text)) return null;
  const d = { ...awaiting.draft };
  if (awaiting.need === 'project') return projectReply(text, c);
  if (awaiting.need === 'title') {
    const w = when(text, c);
    const given = w.date || w.time;
    d.title = tidy(given ? w.title : text);
    if (d.kind === 'task' && given) Object.assign(d, { due: w.date, remindAt: w.time });
    if (d.kind === 'reminder' && given) Object.assign(d, { date: w.date ?? d.date, time: w.time ?? d.time });
    if (d.kind === 'event') {
      if (!w.date) return ask(`Which day is “${d.title}”?`, { need: 'date', draft: d });
      return eventReply(`${d.title} on ${formatMonthDay(w.date)}${w.time ? ` at ${formatTime(w.time)}` : ''}`, c);
    }
    return d.title ? preview(d, c, `Should I create this ${d.kind}?`) : ask('What should it be called?', { need: 'title', draft: d });
  }
  if (d.kind !== 'event') return null;
  if (awaiting.need === 'date') {
    const w = when(text, c);
    if (!w.date) return ask('I didn’t catch a day. Try “Friday”, “tomorrow” or “May 3”.', awaiting);
    d.date = w.date;
    if (w.time) return eventReply(`${d.title} on ${formatMonthDay(w.date)} at ${formatTime(w.time)}`, c);
    return ask(`What time does “${d.title}” start?`, { need: 'time', draft: d });
  }
  const bare = text.trim().replace(/^(?:at )?(\d{1,2})$/i, (_, h) => `${h}:00`);
  const w = when(/^\d{1,2}:\d{2}$/.test(bare) ? `at ${bare}` : bare, c);
  if (!w.time) return ask('I didn’t catch a time. Try “3pm” or “14:30”.', awaiting);
  return eventReply(`${d.title} on ${formatMonthDay(d.date)} at ${formatTime(w.time)}`, c);
}

const formatMonthDay = (d: DateKey) => formatLong(d).split(', ')[1];

// ---------------------------------------------------------------- router

export function answer(message: string, c: Context, awaiting?: Awaiting | null, ids: Ids = defaultIds): Reply {
  const raw = message.trim().slice(0, 5000);
  // Only the command line decides the intent; pasted content after it is data.
  const split = raw.match(/^([^:\n]{0,120})(?::(?!\d)|\n)\s*([\s\S]+)$/);
  const head = (split ? split[1] : raw).trim();
  const body = split?.[2].trim() ?? '';
  if (!raw) return unsupported();

  if (awaiting) {
    const reply = followUp(raw, awaiting, c);
    if (reply) return reply;
  }

  const clean = head
    .replace(/^(?:(?:hey|hi|ok|okay|so)\s*,?\s+)?(?:(?:can|could|would|will) you\s+)?(?:please\s+)?(?:(?:i (?:want|need|would like) (?:you )?to|help me(?: to)?|let['’]s)\s+)?/i, '')
    .replace(/\s*,?\s*please[.!]?$/i, '')
    .replace(/[.!]+$/, '')
    .trim();
  const t = clean.toLowerCase();

  if (/^(do ?n[o'’]?t|never|stop)\b/.test(t)) return say('Okay, I won’t change anything.');

  // Things outside the app.
  const outside = clean.match(/^(email|e-mail|text|message|call|phone|order|buy me|book|pay|send|play|translate|navigate to|turn (?:on|off))\b\s*(.*)$/i);
  if (outside) {
    return say('I can’t do that: I only work with your DAYFLOW tasks, calendar, notes, routines and lists.', {
      type: 'choices', options: [{ label: `Remind me to ${clean.toLowerCase()}`, say: `remind me to ${clean}` }],
    });
  }

  // Organizing pasted text.
  if (body) {
    const listTo = clean.match(/^(?:new |create (?:a )?|add (?:a )?|save (?:a )?)?note(?: called| titled)?\s*(.*)$/i);
    if (listTo) return preview({ kind: 'note', title: tidy(listTo[1]) || body.split('\n')[0].slice(0, 60), body }, c, 'Should I save this note?');
    const named = clean.match(/^(?:(?:make|create|build) (?:a |me a )?)?(?:check ?list|packing list)(?: for (.+))?$/i);
    if (named) return say(`Here’s your checklist. ${LOCAL}`, checklistBlock(named[1] ? cap(named[1]) : 'Checklist', splitItems(body), ids));
    const organized = organizeContent(t, body, ids);
    if (organized) return organized;
    if (/^(add|create)\b.*\btasks?\b/.test(t)) {
      const items = splitItems(body);
      return say(`Approve the tasks you want to keep.`, ...items.slice(0, 20).map((title) => proposeCreate({ ...taskDraft('x', c), title }, c, ids)));
    }
  }

  // Deleting.
  const del = t.match(/^(?:delete|remove|erase|get rid of|clear|cancel)\b\s*(.*?)[.!]?$/);
  if (del) return deleteReply(del[1], c);

  // Planning.
  if (/(?:make|find) (?:room|time) (?:for|to) /.test(t)) return planReply(clean, c, ids);
  if (/^(?:plan|organi[sz]e|schedule(?= (?:my |the )?(?:day|today|tomorrow|tonight|weekend|morning|afternoon|evening|week|tasks)\b)|build (?:me )?(?:a )?(?:schedule|plan)(?: for)?)\b.*\b(day|today|tomorrow|weekend|morning|afternoon|evening|tonight|week|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/.test(t) && !/routine|project|party/.test(t)) return planReply(t, c, ids);

  // Organizing saved things.
  if (/^(organi[sz]e|sort|group|categori[sz]e)\b.*\bnotes?\b/.test(t)) return organizeNotes(c);
  if (/^(organi[sz]e|tidy|sort|clean up)\b.*\btasks?\b/.test(t)) return tidyTasks(c);
  if (/^organi[sz]e\b.*\bideas\b/.test(t)) {
    const ideas = c.notes.filter((n) => n.folder === 'Ideas').map((n) => n.title || n.body.slice(0, 60));
    return ideas.length ? say(`Your saved ideas, grouped by keywords. ${LOCAL}`, { type: 'groups', title: 'Ideas', groups: groupByTopic(ideas) }) : say('You have no saved ideas yet. You can also paste them after a colon: “organize these ideas: …”.');
  }
  if (/^(organi[sz]e|turn|make|simplify)\b.*\b(this|these)\b/.test(t)) return say('Paste the text after a colon or on a new line, for example “turn this into a checklist: milk, eggs, bread”.');
  if (/summar.*\bnote\b|\bnote\b.*summar/.test(t)) {
    const wanted = t.replace(/^.*?note\s*/, '').trim();
    const sorted = [...c.notes].sort((a, b) => b.updatedAt - a.updatedAt);
    const note = wanted ? match(wanted, sorted)[0] : sorted[0];
    if (!note) return say('I couldn’t find that note.');
    const lines = keyLines(note.body);
    return say(lines.length ? `Key lines from “${note.title || 'Untitled'}” (nothing rewritten):\n${bullets(lines)}` : `“${note.title}” has no text yet.`, { type: 'links', title: 'Open', items: [{ kind: 'note', id: note.id, title: note.title || 'Untitled', hint: 'note' }] });
  }

  // Routines, projects, checklists, study.
  const project = clean.match(/^(?:plan|split|break down|start|create|make)\b(?: me)? ?(?:a |an |the |my |this )?(?:new )?project\b(?: (?:for|called|named|to))?\s*(.*?)(?: into (?:smaller )?(?:tasks|steps))?$/i);
  if (project) return projectReply(body || project[1].replace(/\s*\binto (?:smaller )?(?:tasks|steps)$/i, ''), c);
  if (/\broutine\b/.test(t) && /^(make|build|create|add|start|suggest|give|set up|i want)\b|template/.test(t)) return routineReply(t, c);
  if (/check ?list|packing list/.test(t) && !/^(find|show|open|add .+ to)\b/.test(t)) {
    const found = CHECKLISTS.find(([re]) => re.test(t));
    if (found) return say('Here’s a starter checklist. Tick items off here, or save it.', checklistBlock(found[1], found[2], ids));
    return say('Tell me the items after a colon, like “checklist for camping: tent, torch, water”. I have starters for packing, camping, cleaning, parties and moving.');
  }
  if (/\b(study|revise|revision)\b.*\b(test|exam|quiz)\b|^(study help|study plan)/.test(t)) return study(clean, c, ids);

  // Changing existing things (before creating, so "mark X done" isn't a new task).
  const changed = modifyReply(clean, c);
  if (changed) return changed;

  // Creating.
  let m = clean.match(/^(?:set (?:a |an )?reminder|remind me|add (?:a )?reminder|create (?:a )?reminder|new reminder)(?:\s+(?:to|about|for|that))?\b\s*(.*)$/i);
  if (m) return reminderReply(m[1], c);
  m = clean.match(/^(?:create|make|start|new)(?: (?:a|me a))?(?: new)?(?: shared)? list(?: (?:called|named|for))?\s*(.*)$/i);
  if (m) {
    const title = tidy(m[1]);
    return title ? preview({ kind: 'list', title, items: [] }, c, 'Should I create this list? It stays private until you invite someone.') : say('What should the list be called? Say “create a list called Groceries”.');
  }
  m = clean.match(/^(?:add|put) (.+?) (?:to|on|onto) (?:my |the )?(.*?)\s*list$/i);
  if (m && !/^(to-?do|task)$/i.test(m[2])) return listAdd(m[1], m[2], c, ids);
  m = clean.match(/^(?:add|put) (.+?) (?:to|on) (?:my )?(?:tasks?|to-?dos?|to-?do list)\b(.*)$/i);
  if (m) return offerTask(taskDraft(`${m[1]} ${m[2]}`.trim(), c), c);
  m = clean.match(/^(?:add|put|schedule|create|make|book in|new)\b(?: (?:a|an))?(?: new)? ?(.*?)(?: (?:to|on|in) (?:my )?calendar)(.*)$/i);
  if (m) return eventReply(`${m[1].replace(/^(event|appointment)\s*(called|for)?\s*/i, '')} ${m[2]}`.trim(), c);
  m = clean.match(/^(?:(?:add|create|make|new)(?: (?:a|an))?(?: new)? (?:event|appointment)|schedule(?: (?:a|an))?)(?: (?:called|for))?\b\s*(.*)$/i);
  if (m) return eventReply(m[1], c);
  m = clean.match(/^(?:create|make|add|new)(?: (?:a|an|the))?(?: new)? note(?: (?:called|titled|about|that says))?\s*(.*)$/i);
  if (m) return m[1] ? preview({ kind: 'note', title: tidy(m[1]).slice(0, 60), body: m[1] }, c, 'Should I save this note?') : say('What should the note say? Put it after a colon: “new note: call the school on Monday”.');
  m = clean.match(/^(?:create|make|add|new|start)(?: (?:a|an|me a))?(?: new)? (?:task|to-?do)\b(?:\s*(?:to|called|named|:))?\s*(.*)$/i);
  if (m) return offerTask(taskDraft(m[1], c), c);
  m = clean.match(/^add (.+)$/i);
  if (m) {
    const d = taskDraft(m[1], c);
    if (!d.title) return offerTask(d, c);
    return say(`Where should “${d.title}” go?`, { type: 'choices', options: [
      { label: 'A task', action: { type: 'create', id: ids.next(), draft: d } },
      ...c.lists.slice(0, 4).map((l) => ({ label: `${l.title} list`, say: `add ${m![1]} to my ${l.title} list` })),
      { label: 'My calendar', say: `schedule ${m[1]}` },
    ] });
  }

  // Questions and views.
  const w = when(t, c);
  if (/\bhow many\b/.test(t) && /task|left|remain|to ?do/.test(t)) {
    const all = open(c);
    const late = all.filter((x) => isOverdue(x, c.today)).length;
    const due = all.filter((x) => x.due === c.today).length;
    return say(all.length ? `You have ${count(all.length, 'open task')}: ${due} due today and ${late} overdue.` : 'You have no open tasks.', ...(all.length ? [taskBlock('Open tasks', all)] : []));
  }
  if (/\b(focus|priorit|most important|what should i do)\b|priorities/.test(t)) {
    const top = (focusTasks(c).length ? focusTasks(c) : open(c)).slice(0, 3);
    return top.length ? say(`Here ${top.length === 1 ? 'is your top priority' : `are your ${top.length === 3 ? 'three' : 'two'} top priorities`}.`, taskBlock('Priorities', top)) : say('Nothing is pressing: you have no open tasks.');
  }
  if (/overdue|behind|\blate\b|missed/.test(t)) {
    const late = open(c).filter((x) => isOverdue(x, c.today));
    return late.length ? say(`${count(late.length, 'overdue task')}:`, taskBlock('Overdue', late)) : say('Nothing is overdue.');
  }
  if (/deadline|due (soon|this|next)|coming due/.test(t)) {
    const soon = open(c).filter((x) => x.due && x.due <= addDays(c.today, 14));
    const projects = c.projects.filter((p) => p.due && p.due >= c.today && p.due <= addDays(c.today, 30));
    if (!soon.length && !projects.length) return say('No deadlines in the next two weeks.');
    return say('Upcoming deadlines:', ...(soon.length ? [taskBlock('Tasks', soon)] : []), ...(projects.length ? [{ type: 'links', title: 'Projects', items: projects.map((p) => ({ kind: 'project', id: p.id, title: p.title, hint: formatRelative(p.due!, c.today) })) } satisfies Block] : []));
  }
  if (/free|available|open (time|slots?)|spare time|when am i/.test(t)) {
    const date = w.date ?? c.today;
    const from = date === c.today ? Math.max(toMinutes(c.settings.dayStart), toMinutes(c.time)) : toMinutes(c.settings.dayStart);
    const gaps = freeGaps(commitments(c, date), from, toMinutes(c.settings.dayEnd)).filter(([a, b]) => b - a >= 30);
    return say(gaps.length ? `Free time ${formatRelative(date, c.today).toLowerCase()} (within ${formatTime(c.settings.dayStart)} – ${formatTime(c.settings.dayEnd)}):\n${bullets(gaps.map(([a, b]) => `${formatTime(toTime(a))} – ${formatTime(toTime(b))}`))}` : 'You have no free stretch of 30 minutes or more in your available hours.');
  }
  if (/\b(weekly|week['’]s) (schedule|calendar)\b|\b(schedule|calendar) (for|this|next) (the |this |next )?week\b/.test(t)) {
    const from = /next week/.test(t) ? 7 : 0;
    const items = Array.from({ length: 7 }, (_, i) => eventRefs(c, addDays(c.today, from + i))).flat().slice(0, 40);
    return items.length ? say(`Your schedule for ${from ? 'next week' : 'the next 7 days'}:`, { type: 'events', title: 'Week', items }) : say('Nothing is on your calendar for that week.');
  }
  const brief: BriefingKind | null = /evening recap|recap|how did (today|my day) go/.test(t) ? 'evening' : /week(ly)?\b.*(summar|overview|review)|(summar|overview|review).*\bweek|how was my week|my week\b/.test(t) ? 'weekly' : /briefing|brief me|good morning|morning overview/.test(t) ? 'morning' : null;
  if (brief) return briefingReply(brief, c);
  if (/routine|habit/.test(t) && !/^(find|search|open)\b/.test(t)) return routinesView(c);
  if (/weather|rain|temperature|forecast|umbrella/.test(t)) {
    const x = c.weather;
    if (!x) return say('I don’t have a forecast. Live weather is optional: set it up from the Weather screen if this build has it switched on.');
    return say(`Last forecast for ${x.place}, fetched ${formatRelative(toDay(x.fetchedAt), c.today).toLowerCase()} at ${formatTime(new Date(x.fetchedAt).toTimeString().slice(0, 5))}: ${condition(x.current.code).label}, ${Math.round(x.current.temp)}°.`);
  }
  if (/\b(upcoming|next)\b.*\b(events?|appointment|calendar)\b|\bmy (next )?(events|appointments)\b|^next event/.test(t)) {
    const items = Array.from({ length: 14 }, (_, i) => eventRefs(c, addDays(c.today, i), i === 0 ? c.time : undefined)).flat().slice(0, 10);
    if (items.length) return say(`Your upcoming events (next 14 days):`, { type: 'events', title: 'Upcoming', items });
    const next = nextEvent(c.events, c.today, c.time);
    return next ? say('Nothing in the next two weeks. Your next event is:', { type: 'events', title: 'Next', items: [{ id: next.event.id, date: next.date }] }) : say('You have no upcoming events.');
  }
  if (/reminders?\b/.test(t) && !/^(find|search)\b/.test(t)) {
    const list = c.reminders.filter((r) => !r.done).slice(0, 10);
    return list.length ? say(`You have ${count(list.length, 'reminder')}.`, { type: 'links', title: 'Reminders', items: list.map((r) => ({ kind: 'reminder', id: r.id, title: r.title, hint: `${formatRelative(r.date, c.today)}, ${formatTime(r.time)}` })) }) : say('You have no reminders set.');
  }
  const find = clean.match(/^(?:find|search(?: for)?|look for|look up|open|where(?: is|['’]s)|show(?: me)?(?: my)?(?= .*\b(?:list|note)\b))\s+(.+)$/i);
  if (find && !/\b(schedule|agenda|today|tomorrow|week)\b/i.test(find[1]) && !/^(my )?(open )?tasks$/i.test(find[1])) return findReply(find[1].toLowerCase(), c);
  if (/\btasks?\b|to ?do/.test(t) && /^(show|list|what|see|view|my)/.test(t)) {
    const list = w.date ? open(c).filter((x) => x.due === w.date) : open(c);
    return list.length ? say(`${count(list.length, 'open task')}${w.date ? ` due ${formatRelative(w.date, c.today).toLowerCase()}` : ''}.`, taskBlock('Tasks', list)) : say(w.date ? `No tasks are due ${formatRelative(w.date, c.today).toLowerCase()}.` : 'You have no open tasks.');
  }
  if (/what(['’]s| is| do i have)?\b.*\b(on|happening|schedule|plan|today|tomorrow)|\bschedule\b|agenda|do i have (anything|something|plans)|anything (on|today|tomorrow)|summar.*\b(day|today|tomorrow)\b|^(today|tomorrow)$/.test(t)) return dayView(c, w.date ?? c.today);
  if (/^(plan|plan my|organi[sz]e)$/.test(t)) return planReply('plan today', c, ids);
  if (/^(help|what can you do)\??$/.test(t)) return say(`I follow set commands on your device. For example:\n${bullets(HELP_EXAMPLES)}`);
  return unsupported();
}

const toDay = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
