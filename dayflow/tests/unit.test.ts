import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths, formatTime, monthGrid, weekOf } from '../src/logic/dates';
import { filterNotes } from '../src/logic/notes';
import { nextEvent, occursOn } from '../src/logic/recurrence';
import { dayProgress, filterTasks, isOverdue, nextDue, toggleTask } from '../src/logic/tasks';
import { Outbox, overlay, type Entry, type KV, type Sent } from '../src/services/outbox';
import { bestWeekday, completedByDay, weeklyTrend, weekSummary } from '../src/logic/insights';
import { merge } from '../src/logic/merge';
import { parseWhen } from '../src/logic/parse';
import { prefsOf } from '../src/logic/prefs';
import { atLocal, diffSchedule, planReminders } from '../src/logic/reminders';
import { consistency, doneSteps, toggleStep } from '../src/logic/routines';
import { buildIndex, highlight, search } from '../src/logic/search';
import { forecastUrl, parseForecast } from '../src/logic/weather';
import { answer, briefing, freeTime } from '../src/assistant/local';
import type { Context } from '../src/assistant/types';
import { DEFAULT_PRIORITIES } from '../src/logic/prefs';
import type { CalendarEvent, Note, Routine, Task } from '../src/types';

const event = (p: Partial<CalendarEvent>): CalendarEvent => ({ id: 'e', title: 'E', description: '', date: '2026-01-31', start: '09:00', end: '10:00', repeat: 'none', until: null, skipped: [], color: '#000', createdAt: 0, ...p });
const task = (p: Partial<Task>): Task => ({ id: 't', title: 'T', priority: 'low', due: null, category: '', done: false, completedAt: null, createdAt: 0, ...p });
const tick = () => new Promise((r) => setTimeout(r, 5));

test('dates: month clamping, grid, week, time', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(monthGrid('2026-12-15').length, 42);
  assert.equal(weekOf('2026-12-29')[0], '2026-12-27');
  assert.equal(formatTime('00:05'), '12:05 AM');
  assert.equal(formatTime('15:00'), '3:00 PM');
});

test('recurrence: rules, end date and skipped occurrences', () => {
  assert.ok(occursOn(event({ repeat: 'weekly' }), '2026-02-07'));
  assert.ok(!occursOn(event({ repeat: 'weekly' }), '2026-02-08'));
  assert.ok(!occursOn(event({ repeat: 'monthly' }), '2026-02-28'));
  assert.ok(occursOn(event({ repeat: 'monthly' }), '2026-03-31'));
  assert.ok(occursOn(event({ repeat: 'yearly' }), '2027-01-31'));
  assert.ok(!occursOn(event({ repeat: 'daily', until: '2026-02-01' }), '2026-02-02'));
  assert.ok(!occursOn(event({ repeat: 'daily', skipped: ['2026-02-01'] }), '2026-02-01'));
  assert.ok(!occursOn(event({ repeat: 'daily' }), '2026-01-30'));
  assert.equal(nextEvent([event({ repeat: 'daily' })], '2026-02-01', '11:00')?.date, '2026-02-02');
});

test('tasks: overdue, filters, ordering, progress', () => {
  const list = [task({ id: 'a', due: '2026-01-02', priority: 'high' }), task({ id: 'b', due: '2026-01-01', category: 'School' }), task({ id: 'c', due: '2026-01-02', done: true })];
  assert.ok(isOverdue(list[1], '2026-01-02'));
  assert.ok(!isOverdue(list[2], '2026-01-03'));
  assert.deepEqual(filterTasks(list, '2026-01-02').map((t) => t.id), ['b', 'a', 'c']);
  assert.deepEqual(filterTasks(list, '2026-01-02', { filter: 'overdue' }).map((t) => t.id), ['b']);
  assert.deepEqual(filterTasks(list, '2026-01-02', { query: 'school' }).map((t) => t.id), ['b']);
  assert.deepEqual(filterTasks(list, '2026-01-02', { sort: 'priority' }).map((t) => t.id), ['a', 'b', 'c']);
  assert.deepEqual(dayProgress(list, '2026-01-02', () => true), { done: 1, total: 3, ratio: 1 / 3 });
});

test('notes: pinned first, searches body', () => {
  const note = (p: Partial<Note>): Note => ({ id: 'n', title: '', body: '', folder: '', pinned: false, updatedAt: 0, createdAt: 0, ...p });
  const notes = [note({ id: 'new', updatedAt: 9 }), note({ id: 'pin', pinned: true, body: 'Milk' })];
  assert.deepEqual(filterNotes(notes, '', null).map((n) => n.id), ['pin', 'new']);
  assert.deepEqual(filterNotes(notes, 'milk', null).map((n) => n.id), ['pin']);
});

function memory(): KV & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => void data.set(k, v), removeItem: async (k) => void data.delete(k) };
}
const handlers = (send: (e: Entry) => Promise<Sent>, rejected: (e: Entry, x: unknown) => void = () => assert.fail('rejected')) => ({ send, rejected, committed: () => {} });
const echo = async (e: Entry) => ({ data: e.data, conflicts: [] });
const offline = () => Promise.reject(Object.assign(new Error('offline'), { code: 'unavailable' }));

test('outbox: offline changes survive a restart and send in order, once', async () => {
  const store = memory();
  const first = new Outbox(store, 'k', handlers(offline), undefined, 60_000);
  await first.write('lists/1', { title: 'first' }, null);
  await first.write('lists/1', { title: 'second' }, { title: 'first' });
  await first.write('tasks/2', null, { title: 'x' });
  await tick();
  first.stop();

  const sent: Entry[] = [];
  const next = new Outbox(store, 'k', handlers(async (e) => (sent.push(e), echo(e))), (p) => (p.startsWith('lists/') ? p : `users/u/${p}`));
  next.start();
  await tick();
  assert.deepEqual(sent.map((e) => [e.path, e.data, e.base]), [['lists/1', { title: 'second' }, null], ['users/u/tasks/2', null, { title: 'x' }]]);
  assert.equal(next.pending().length, 0);
  assert.equal(store.data.size, 0);
});

test('outbox: an edit made while sending builds on the version just sent', async () => {
  const sent: Entry[] = [];
  let release = () => {};
  const box = new Outbox(memory(), 'k', handlers(async (e) => {
    sent.push({ ...e });
    if (sent.length === 1) await new Promise<void>((r) => (release = r));
    return echo(e);
  }));
  await box.write('a/1', { v: 1 }, null);
  await tick();
  await box.write('a/1', { v: 2 }, { v: 1 });
  release();
  await tick();
  assert.deepEqual(sent.map((e) => [e.data, e.base]), [[{ v: 1 }, null], [{ v: 2 }, { v: 1 }]]);
});

test('outbox: a refused change is dropped and reported', async () => {
  const errors: unknown[] = [];
  const box = new Outbox(memory(), 'k', handlers(() => Promise.reject(Object.assign(new Error('no'), { code: 'permission-denied' })), (_e, x) => errors.push(x)));
  await box.write('a/1', {}, null);
  await tick();
  assert.equal(errors.length, 1);
  assert.equal(box.pending().length, 0);
});

test('overlay: pending saves and deletes apply over server data', () => {
  const pending: Entry[] = [{ path: 'u/tasks/a', data: null, base: null, seq: 1 }, { path: 'u/tasks/b', data: { title: 'B' }, base: null, seq: 2 }, { path: 'u/notes/c', data: {}, base: null, seq: 3 }];
  assert.deepEqual(overlay([{ id: 'a' }], pending, 'u/tasks/'), [{ id: 'b', title: 'B' }]);
});

test('merge: separate changes combine, clashes keep the server copy', () => {
  const base = { title: 'T', done: false, items: { a: { done: false }, b: { done: false } }, subtasks: [{ id: '1', done: false }] };
  const mine = { ...base, done: true, items: { a: { done: true }, b: { done: false }, c: { done: false } }, subtasks: [{ id: '1', done: true }] };
  const theirs = { ...base, title: 'New', items: { b: { done: true } }, subtasks: [{ id: '1', done: false }, { id: '2', done: false }] };
  const r = merge(base, mine, theirs);
  assert.deepEqual(r.conflicts, ['items.a']); // checked by me, deleted by them: stays deleted, and is reported
  assert.deepEqual(r.data, { title: 'New', done: true, items: { b: { done: true }, c: { done: false } }, subtasks: [{ id: '1', done: true }, { id: '2', done: false }] });
  const clash = merge({ body: 'x' }, { body: 'mine' }, { body: 'theirs' });
  assert.deepEqual(clash, { data: { body: 'theirs' }, conflicts: ['body'] });
  assert.equal(merge({ a: 1 }, null, { a: 2 }).conflicts.length, 1);
  assert.deepEqual(merge({ a: 1 }, null, { a: 1 }).data, null);
  assert.deepEqual(merge(null, { a: 1 }, null).data, { a: 1 });
  assert.deepEqual(merge({ a: 1 }, { a: 2 }, null), { data: null, conflicts: ['deleted'] });
  assert.deepEqual(merge({ s: ['a'] }, { s: ['a', 'b'] }, { s: ['c', 'a'] }).data, { s: ['c', 'a', 'b'] });
});

test('repeating tasks: next copy once, taken back on reopen', () => {
  const t = task({ id: 'r', due: '2026-01-31', repeat: 'monthly', subtasks: [{ id: 's', title: 's', done: true }] });
  const first = toggleTask(t, [t], 5, '2026-01-31');
  assert.equal(first.save[1].id, 'r_2026-02-28');
  assert.equal(first.save[1].subtasks![0].done, false);
  assert.equal(toggleTask(t, [t, first.save[1]], 6, '2026-01-31').save.length, 1);
  assert.deepEqual(toggleTask(first.save[0], first.save, 7, '2026-01-31').remove, ['r_2026-02-28']);
  assert.equal(nextDue('2026-01-31', 'monthly', '2026-03-05'), '2026-03-31');
  assert.equal(nextDue('2026-01-01', 'daily', '2026-01-09'), '2026-01-10');
});

test('routines: steps, completion history and consistency', () => {
  const r: Routine = { id: 'r', title: 'Morning', doneOn: [], createdAt: 0, steps: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }] };
  const half = toggleStep(r, '2026-01-05', 'a');
  assert.deepEqual([doneSteps(half, '2026-01-05'), half.doneOn], [['a'], []]);
  const full = toggleStep(half, '2026-01-05', 'b');
  assert.deepEqual(full.doneOn, ['2026-01-05']);
  assert.deepEqual(toggleStep(full, '2026-01-05', 'b').doneOn, []);
  assert.deepEqual(consistency({ ...full, days: [1] }, '2026-01-11', 7), { done: 1, scheduled: 1 });
});

test('quick capture reads dates and times', () => {
  const now = new Date(2026, 11, 28, 14, 0); // a Monday
  assert.deepEqual(parseWhen('Call mum tomorrow at 3pm', now), { date: '2026-12-29', time: '15:00', title: 'Call mum' });
  assert.deepEqual(parseWhen('Gym on friday', now), { date: '2027-01-01', time: null, title: 'Gym' });
  assert.deepEqual(parseWhen('Stretch in 30 minutes', now), { date: '2026-12-28', time: '14:30', title: 'Stretch' });
  assert.deepEqual(parseWhen('Wake 7am', now), { date: '2026-12-29', time: '07:00', title: 'Wake' });
  assert.deepEqual(parseWhen('Buy 2 eggs', now), { date: null, time: null, title: 'Buy 2 eggs' });
});

test('reminders: stable ids, preferences, and no duplicate scheduling', () => {
  const src = {
    tasks: [task({ id: 't', due: '2026-01-02', remindAt: '09:00' })],
    events: [event({ id: 'e', date: '2026-01-01', repeat: 'daily', reminder: 30 })],
    routines: [], reminders: [{ id: 'm', title: 'M', date: '2026-01-02', time: '08:00', repeat: 'none' as const, done: false, createdAt: 0 }],
  };
  const all = { tasks: true, events: true, routines: true, reminders: true };
  const plan = planReminders(src, all, atLocal('2026-01-02', '00:00'), atLocal('2026-01-02', '23:59'));
  assert.deepEqual(plan.map((d) => d.id), ['reminder-m-2026-01-02-0800', 'event-e-2026-01-02-0900', 'task-t-2026-01-02-0900']);
  assert.equal(plan[1].at, atLocal('2026-01-02', '08:30'));
  assert.equal(planReminders(src, { ...all, events: false }, atLocal('2026-01-02', '00:00'), atLocal('2026-01-02', '23:59')).length, 2);
  const once = diffSchedule([], plan);
  const again = diffSchedule(once.add.map((a) => a.identifier), plan);
  assert.deepEqual([again.add.length, again.cancel.length], [0, 0]);
  assert.equal(diffSchedule(once.add.map((a) => a.identifier), plan.slice(1)).cancel.length, 1);
});

test('search: ranks titles first, filters kinds, highlights', () => {
  const index = buildIndex({ tasks: [task({ id: '1', title: 'Math homework' })], notes: [{ id: '2', title: 'Ideas', body: 'math club', folder: 'Ideas', pinned: false, updatedAt: 9, createdAt: 0 }], events: [], routines: [], lists: [], projects: [] });
  assert.deepEqual(search(index, 'math').map((e) => e.id), ['1', '2']);
  assert.deepEqual(search(index, 'math', 'idea').map((e) => e.id), ['2']);
  assert.deepEqual(search(index, 'math zzz'), []);
  assert.deepEqual(highlight('A (b) Math', 'math (b').filter((p) => p.match).map((p) => p.text), ['(b', 'Math']);
});

test('insights count only recorded activity', () => {
  assert.equal(bestWeekday([task({})]), null);
  const done = task({ done: true, completedAt: new Date(2026, 0, 5, 12).getTime() });
  assert.deepEqual(completedByDay([done], '2026-01-06', 3).map((d) => d.count), [0, 1, 0]);
  assert.equal(weeklyTrend([done], '2026-01-06', 2)[1].count, 1);
  assert.equal(weekSummary([], [], [], '2026-01-06').done, 0);
});

test('weather: parses the service response and rejects bad data', () => {
  assert.throws(() => parseForecast({}, 'X', 'celsius', 0));
  const url = forecastUrl('https://api.open-meteo.com', undefined, { name: 'X', latitude: 1, longitude: 2, auto: false }, 'celsius');
  assert.match(url, /latitude=1\.000&longitude=2\.000/);
  assert.ok(!url.includes('apikey'));
  const one = (isDay: number) => parseForecast({ current: { time: '2026-01-01T00:00', temperature_2m: 1, apparent_temperature: 1, weather_code: 0, is_day: isDay },
    hourly: { time: ['2026-01-01T00:00'], temperature_2m: [1], weather_code: [0], is_day: [isDay] }, daily: { time: [] } }, 'X', 'celsius', 0).hours[0];
  assert.deepEqual([one(0).isDay, one(1).isDay], [false, true]);
});

test('preferences: stored widget order is kept and new widgets appear', () => {
  const prefs = prefsOf({ prefs: { widgets: [{ id: 'weather', visible: false }] } } as never);
  assert.deepEqual(prefs.widgets[0], { id: 'weather', visible: false });
  assert.equal(prefs.widgets.length, 10);
});

const context = (p: Partial<Context>): Context => ({ today: '2026-12-28', time: '09:00', tasks: [], events: [], routines: [], notes: [], priorities: DEFAULT_PRIORITIES, categories: ['School'], ...p });

test('assistant: plans from real data and finds open time', () => {
  const c = context({ events: [event({ title: 'Class', date: '2026-12-28', start: '12:00', end: '13:00' })], tasks: [task({ title: 'Essay', due: '2026-12-27' })] });
  assert.deepEqual(freeTime(c, '2026-12-28'), [['09:00', '12:00'], ['13:00', '21:00']]);
  const plan = answer('Plan my day', c).text;
  assert.match(plan, /Class/);
  assert.match(plan, /Essay \(overdue\)/);
  assert.match(briefing(c), /1 overdue/);
  assert.match(briefing(context({})), /Nothing else on your calendar/);
  assert.match(answer('what is the meaning of life', c).text, /rules on your device/);
});

test('assistant: proposes changes without making them', () => {
  const tasks = [task({ id: 'x', title: 'Math test revision', due: '2026-12-27' })];
  const [p] = answer('organize my tasks', context({ tasks })).proposals;
  assert.ok(p.type === 'update');
  assert.deepEqual([p.task.due, p.task.category, p.task.priority], ['2026-12-28', 'School', 'high']);
  assert.equal(tasks[0].due, '2026-12-27'); // the original is untouched
  const list = answer('checklist for camping: tent, torch', context({})).proposals[0];
  assert.ok(list.type === 'create' && list.title === 'Camping' && list.subtasks.length === 2);
  const study = answer('study for Spanish test on friday', context({})).proposals[0];
  assert.ok(study.type === 'create' && study.title === 'Study for Spanish test' && study.due === '2027-01-01' && study.subtasks.length === 4);
});
