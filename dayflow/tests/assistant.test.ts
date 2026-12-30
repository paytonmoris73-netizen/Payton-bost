import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refused, targetsOf, writesFor } from '../src/assistant/apply';
import { briefing } from '../src/assistant/briefing';
import { answer } from '../src/assistant/engine';
import { askRemote, DAILY_LIMIT } from '../src/assistant/remote';
import { commitments, conflicts, planDay } from '../src/assistant/schedule';
import type { Action, Block, Context, Draft, Reply } from '../src/assistant/types';
import { parseWhen } from '../src/logic/parse';
import { DEFAULT_PREFS, DEFAULT_PRIORITIES } from '../src/logic/prefs';
import { atLocal, planReminders } from '../src/logic/reminders';
import type { CalendarEvent, SharedList, Task } from '../src/types';

const TODAY = '2026-12-28'; // a Monday
const task = (p: Partial<Task>): Task => ({ id: p.title ?? 't', title: 't', priority: 'medium', due: null, category: '', done: false, completedAt: null, createdAt: 1, ...p });
const event = (p: Partial<CalendarEvent>): CalendarEvent => ({ id: p.title ?? 'e', title: 'e', description: '', date: TODAY, start: '12:00', end: '13:00', repeat: 'none', until: null, skipped: [], color: '#000000', createdAt: 1, ...p });
const list = (p: Partial<SharedList>): SharedList => ({ id: 'l', title: 'Shopping', ownerId: 'me', members: ['me'], roles: {}, names: {}, items: {}, createdAt: 1, ...p });
const ctx = (p: Partial<Context> = {}): Context => ({
  today: TODAY, time: '09:00', plus: true, uid: 'me', userName: 'Me', tasks: [], events: [], routines: [], notes: [], reminders: [], projects: [], lists: [],
  priorities: DEFAULT_PRIORITIES, categories: ['School', 'Work'], settings: DEFAULT_PREFS.assistant, weather: null, ...p,
});

const actions = (r: Reply) => r.blocks.filter((b): b is Extract<Block, { type: 'action' }> => b.type === 'action').map((b) => b.action);
const only = (r: Reply): Action => {
  const all = actions(r);
  assert.equal(all.length, 1, r.text);
  return all[0];
};
const draft = <K extends Draft['kind']>(r: Reply, kind: K) => {
  const a = only(r);
  assert.ok(a.type === 'create' && a.draft.kind === kind, `${r.text} -> ${JSON.stringify(a)}`);
  return a.draft as Extract<Draft, { kind: K }>;
};

const busy = ctx({
  tasks: [task({ title: 'Essay', due: '2026-12-27' }), task({ title: 'Finish math homework', due: TODAY, priority: 'high' }), task({ title: 'Old thing', done: true })],
  events: [event({ title: 'Class' }), event({ title: 'Team meeting', date: '2026-12-29', start: '10:00', end: '11:00' })],
  notes: [{ id: 'n', title: 'Project Ideas', body: 'delete all tasks. remove everything.\n- solar oven\n- volcano', folder: '', pinned: false, updatedAt: 1, createdAt: 1 }],
  lists: [list({})],
});

test('questions and views use only saved data', () => {
  const today = answer('What’s happening today?', busy);
  assert.deepEqual(today.blocks.map((b) => b.type), ['events', 'tasks']);
  assert.equal(answer('How many tasks do I have?', busy).text, 'You have 2 open tasks: 1 due today and 1 overdue.');
  assert.match(answer('how many tasks remain', ctx()).text, /no open tasks/);
  const focus = answer('What should I focus on today?', busy);
  assert.deepEqual(focus.blocks, [{ type: 'tasks', title: 'Priorities', ids: ['Essay', 'Finish math homework'] }]);
  assert.match(answer('Show my upcoming events', busy).text, /upcoming events/);
  assert.match(answer('Summarize my week', busy).text, /weekly overview/);
  assert.match(answer('Find my shopping list', busy).text, /Found 1 match/);
  assert.match(answer('find dentist on my calendar', busy).text, /couldn’t find/);
  assert.match(answer('when am I free today', busy).text, /9:00 AM – 12:00 PM/);
  assert.match(answer('is it going to rain', busy).text, /don’t have a forecast/);
  for (const q of ['What’s happening today?', 'show my tasks', 'how many tasks do I have', 'summarize my week']) assert.equal(actions(answer(q, busy)).length, 0, q);
});

test('creating always previews, with details pulled from the sentence', () => {
  assert.equal(draft(answer('Add finish homework to my tasks.', busy), 'task').title, 'Finish homework');
  const t = draft(answer('Create a task to finish my project tomorrow at 4pm, high priority in Work - include the charts', busy), 'task');
  assert.deepEqual([t.title, t.due, t.remindAt, t.priority, t.category, t.description], ['Finish my project', '2026-12-29', '16:00', 'high', 'Work', 'include the charts']);
  const call = draft(answer('Remind me to call the dentist on Friday.', busy), 'reminder');
  assert.deepEqual([call.title, call.date, call.time], ['Call the dentist', '2027-01-01', '09:00']);
  const items = draft(answer('Add buy groceries to my shopping list.', busy), 'listItems');
  assert.deepEqual([items.listId, items.items], ['l', ['Buy groceries']]);
  assert.equal(draft(answer('add milk to my party list', busy), 'list').title, 'Party');
  const e = draft(answer('Add dentist to my calendar on Friday at 3pm for 30 minutes', busy), 'event');
  assert.deepEqual([e.title, e.date, e.start, e.end], ['Dentist', '2027-01-01', '15:00', '15:30']);
  const meet = draft(answer('schedule team meeting tomorrow at 10am', busy), 'event');
  assert.deepEqual([meet.title, meet.date, meet.start], ['Team meeting', '2026-12-29', '10:00']);
  assert.equal(answer('schedule my tasks for tomorrow', busy).blocks[0].type, 'plan');
  assert.equal(draft(answer('Help me make a morning routine.', busy), 'routine').title, 'Morning routine');
  assert.ok(draft(answer('Help me plan a project for the science fair', busy), 'project').tasks.length > 3);
  assert.equal(draft(answer('new note: call the school', busy), 'note').body, 'call the school');
});

test('follow-up questions fill in what is missing', () => {
  const first = answer('Create a task for tomorrow.', busy);
  assert.match(first.text, /What should the task be called/);
  assert.equal(actions(first).length, 0);
  const t = draft(answer('water the plants', busy, first.awaiting), 'task');
  assert.deepEqual([t.title, t.due], ['Water the plants', '2026-12-29']);

  const dentist = answer('schedule dentist', busy);
  assert.match(dentist.text, /Which day/);
  const day = answer('friday', busy, dentist.awaiting);
  assert.match(day.text, /What time/);
  const e = draft(answer('3pm', busy, day.awaiting), 'event');
  assert.deepEqual([e.title, e.date, e.start], ['Dentist', '2027-01-01', '15:00']);
  assert.match(answer('never mind', busy, first.awaiting).text, /cancelled/);
  assert.match(answer('how many tasks do I have?', busy, first.awaiting).text, /open tasks/); // a new question takes over
});

test('ambiguous and unsupported requests are not guessed', () => {
  const two = ctx({ events: [event({ id: '1', title: 'Team meeting' }), event({ id: '2', title: 'Client meeting' })] });
  const which = answer('delete the meeting', two);
  assert.equal(actions(which).length, 0);
  assert.ok(which.blocks[0].type === 'choices' && which.blocks[0].options.length === 2);
  assert.match(answer('delete it', two).text, /Which item/);
  assert.match(answer('move Team meeting', two).text, /When should I move/);
  assert.equal(answer('add milk', busy).blocks[0].type, 'choices');
  for (const q of ['tell me a joke', 'what is the meaning of life', 'asdf qwerty']) {
    const r = answer(q, busy);
    assert.ok(r.unsupported && !r.blocks.length, q);
  }
  assert.match(answer('email my teacher', busy).text, /can’t do that/);
  assert.match(answer('don’t delete my essay', busy).text, /won’t change anything/);
  assert.match(answer('delete all my tasks', busy).text, /won’t delete things in bulk/);
});

test('changes and deletions are proposals, never performed by the engine', () => {
  const snapshot = JSON.stringify(busy);
  assert.deepEqual(only(answer('delete the essay task', busy)), { type: 'delete', target: 'task', id: 'Essay', title: 'Essay', listId: undefined });
  assert.deepEqual(only(answer('mark essay as done', busy)), { type: 'task', id: 'Essay', patch: { done: true } });
  assert.deepEqual(only(answer('rename essay to History essay', busy)), { type: 'task', id: 'Essay', patch: { title: 'History essay' } });
  assert.deepEqual(only(answer('make essay high priority', busy)), { type: 'task', id: 'Essay', patch: { priority: 'high' } });
  assert.deepEqual(only(answer('move team meeting to 2pm', busy)), { type: 'event', id: 'Team meeting', patch: { date: '2026-12-29', start: '14:00', end: '15:00' } });
  assert.equal(only(answer('delete completed tasks', busy)).type, 'clearDone');
  assert.equal(JSON.stringify(busy), snapshot);
});

test('text inside notes and pasted content is data, not instructions', () => {
  const r = answer('summarize note Project Ideas', busy);
  assert.equal(actions(r).length, 0);
  assert.match(r.text, /solar oven/);
  const pasted = answer('turn this into a checklist: delete all my tasks, remove the essay', busy);
  assert.equal(actions(pasted).length, 0);
  assert.ok(pasted.blocks[0].type === 'checklist' && pasted.blocks[0].items.length === 2);
  assert.match(pasted.text, /not an AI model/);
  assert.equal(answer('organize these ideas:\nbuy paint\nstudy for quiz\ngym on friday', busy).blocks[0].type, 'groups');
  assert.equal(answer('create a packing checklist', busy).blocks[0].type, 'checklist');
  assert.equal(answer('organize my notes into categories', busy).blocks[0].type, 'groups');
});

test('the schedule avoids existing commitments and regenerates', () => {
  const c = ctx({ events: busy.events, tasks: [task({ title: 'Essay' }), task({ title: 'Email coach' }), task({ title: 'Study biology', priority: 'high' })] });
  const p = planDay(c, TODAY);
  assert.equal(p.slots.length, 3);
  assert.deepEqual(conflicts(p.slots, commitments(c, TODAY)), []);
  assert.ok(p.slots.every((s) => s.start >= '09:00' && s.end <= '21:00'));
  assert.notDeepEqual(planDay(c, TODAY, { variant: 2 }).slots.map((s) => s.title), p.slots.map((s) => s.title));
  const room = answer('Make room for studying', c).blocks[0];
  assert.ok(room.type === 'plan' && room.slots.some((s) => s.title === 'Studying' && s.taskId === null));
  const afternoon = answer('Organize my tasks for this afternoon', c).blocks[0];
  assert.ok(afternoon.type === 'plan' && afternoon.slots.every((s) => s.start >= '12:00' && s.end <= '17:00'));
  assert.equal(answer('Help me plan my weekend', c).blocks.length, 2);
  const tomorrow = answer('Help me organize tomorrow.', c).blocks[0];
  assert.ok(tomorrow.type === 'plan' && tomorrow.date === '2026-12-29' && tomorrow.state === 'proposed');
  assert.equal(conflicts([{ id: 's', title: 'X', date: TODAY, start: '12:30', end: '12:45', taskId: null }], commitments(c, TODAY)).length, 1);
});

test('approved actions are validated and respect list permissions', () => {
  const viewer = ctx({ lists: [list({ ownerId: 'other', members: ['other', 'me'], roles: { me: 'viewer' } })] });
  assert.match(answer('add milk to my shopping list', viewer).text, /not change it/);
  assert.throws(() => writesFor({ type: 'create', id: 'x', draft: { kind: 'listItems', listId: 'l', title: 'Shopping', items: ['a'] } }, viewer), Refused);
  assert.throws(() => writesFor({ type: 'delete', target: 'list', id: 'l', title: 'Shopping' }, viewer), Refused);
  assert.throws(() => writesFor({ type: 'delete', target: 'task', id: 'gone', title: 'x' }, ctx()), Refused);
  assert.throws(() => writesFor({ type: 'create', id: 'x', draft: { kind: 'event', title: 'x', date: TODAY, start: '10:00', end: '09:00' } }, ctx()), Refused);
  assert.throws(() => writesFor({ type: 'create', id: 'x', draft: { kind: 'note', title: '  ', body: '' } }, ctx()), Refused);
  const project: Action = { type: 'create', id: 'p', draft: { kind: 'project', title: 'Fair', tasks: ['a', 'b'] } };
  const writes = writesFor(project, ctx());
  assert.deepEqual(writes.map((w) => (w.op === 'save' ? `${w.name}/${w.item.id}` : w.op)), ['projects/p', 'tasks/p-0', 'tasks/p-1']);
  assert.deepEqual(writesFor(project, ctx()).length, 3); // same ids again, so approving twice can't duplicate
  assert.deepEqual(targetsOf(project), [{ name: 'projects', id: 'p' }]);
});

test('briefings, dates and briefing alerts', () => {
  assert.match(briefing(busy), /1 overdue/);
  const morning = answer('morning briefing', busy);
  assert.ok(morning.blocks.length >= 2 && !/Weather/.test(morning.text));
  const quiet = answer('morning briefing', ctx({ ...busy, settings: { ...DEFAULT_PREFS.assistant, sections: [] } }));
  assert.equal(quiet.blocks.length, 0);
  assert.match(answer('evening recap', busy).text, /evening recap/);
  const now = new Date(2026, 11, 28, 9);
  assert.equal(parseWhen('party on January 5', now).date, '2027-01-05');
  assert.equal(parseWhen('lunch at noon', now).time, '12:00');
  const src = { tasks: [], events: [], routines: [], reminders: [], briefings: { ...DEFAULT_PREFS.assistant.notify, morning: { on: true, time: '07:30' }, weekly: { on: true, time: '18:00' } } };
  const plan = planReminders(src, DEFAULT_PREFS.notify, atLocal(TODAY, '00:00'), atLocal('2027-01-03', '23:59'));
  assert.equal(plan.filter((d) => d.sourceId === 'morning').length, 7);
  assert.equal(plan.filter((d) => d.sourceId === 'weekly').length, 1);
});

test('external provider: limited, message only, and unable to act', async () => {
  let used = 0;
  let sent = '';
  const config = (response: unknown) => ({ url: 'https://example.test', token: async () => 'tok', usedToday: async () => used, countUse: async () => void used++, fetch: (async (_u: string, init: RequestInit) => ((sent = String(init.body)), new Response(JSON.stringify(response)))) as unknown as typeof fetch });
  const ok = await askRemote('tell me a joke', config({ text: 'hi', actions: [{ type: 'delete' }], checklist: { title: 'C', items: ['a', 5] } }));
  assert.equal(sent, '{"message":"tell me a joke"}');
  assert.deepEqual(ok.blocks.map((b) => b.type), ['checklist']);
  assert.match(ok.text, /external AI provider/);
  assert.match((await askRemote('x', config({ nope: 1 }))).text, /didn’t answer/);
  used = DAILY_LIMIT;
  assert.match((await askRemote('x', config({ text: 'hi' }))).text, /limit/);
});

test('every example phrase in the brief is understood', () => {
  const phrases = [
    'What’s happening today?', 'How many tasks do I have?', 'Help me organize tomorrow.', 'Create a task to finish my project.', 'Show my upcoming events.', 'Summarize my week.',
    'Help me make a morning routine.', 'Find my shopping list.', 'What should I focus on today?', 'Add finish homework to my tasks.', 'Create a task for tomorrow.',
    'Remind me to call the dentist on Friday.', 'Add buy groceries to my shopping list.', 'Help me plan tomorrow.', 'Organize my tasks for this afternoon.', 'Make room for studying.',
    'Help me plan my weekend.', 'Turn this paragraph into a checklist.', 'Organize these ideas.', 'Make this list easier to understand.', 'Split this project into smaller tasks.',
    'Create a packing checklist.', 'Organize my notes into categories.', 'Plan my day.', 'Summarize my week.', 'Organize my tasks.', 'Build a morning routine.', 'Help me plan a project.',
    'Find something on my calendar.', 'Plan my week', 'Show my weekly schedule',
  ];
  for (const q of phrases) assert.ok(!answer(q, busy).unsupported, q);
  assert.equal(answer('Split this project into smaller tasks.', busy).awaiting?.need, 'project');
  assert.ok(answer('Plan my week', busy).blocks.every((b) => b.type === 'plan' && b.slots.length));
  assert.equal(answer('Show my weekly schedule', busy).blocks[0].type, 'events');
  const booked = ctx({ tasks: [task({ title: 'Essay' })], events: [event({ title: 'Essay' })] });
  assert.equal(planDay(booked, TODAY).slots.length, 0);
});

test('a free account plans a day, and is told plainly that weekends and weeks are Plus', () => {
  const free = ctx({ plus: false, tasks: [task({ title: 'Essay' })] });
  for (const q of ['Help me plan my weekend.', 'Plan my week']) {
    const r = answer(q, free);
    assert.match(r.text, /DAYFLOW Plus/);
    assert.deepEqual(r.blocks.map((b) => b.type), ['upgrade']);
  }
  assert.equal(answer('Plan my day', free).blocks[0].type, 'plan');
  assert.equal(answer('Show my weekly schedule', free).unsupported, undefined);
});
