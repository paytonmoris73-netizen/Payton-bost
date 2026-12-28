import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths, formatTime, monthGrid, weekOf } from '../src/logic/dates';
import { filterNotes } from '../src/logic/notes';
import { nextEvent, occursOn } from '../src/logic/recurrence';
import { dayProgress, filterTasks, isOverdue } from '../src/logic/tasks';
import { Outbox, overlay, type Entry, type KV } from '../src/services/outbox';
import type { CalendarEvent, Note, Task } from '../src/types';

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
  assert.deepEqual(filterTasks(list, 'all', '', null, '2026-01-02').map((t) => t.id), ['b', 'a', 'c']);
  assert.deepEqual(filterTasks(list, 'overdue', '', null, '2026-01-02').map((t) => t.id), ['b']);
  assert.deepEqual(filterTasks(list, 'all', 'school', null, '2026-01-02').map((t) => t.id), ['b']);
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

test('outbox: offline writes survive a restart and replay once', async () => {
  const store = memory();
  const offline = new Outbox(store, 'k', () => new Promise<void>(() => {}), (e) => assert.fail(String(e)));
  await offline.write('tasks/1', { title: 'first' });
  await offline.write('tasks/1', { title: 'second' });
  await offline.write('tasks/2', null);

  const sent: Entry[] = [];
  const restarted = new Outbox(store, 'k', async (e) => void sent.push(e), (e) => assert.fail(String(e)));
  await restarted.replay();
  await tick();
  assert.deepEqual(sent.map((e) => [e.path, e.data]), [['tasks/1', { title: 'second' }], ['tasks/2', null]]);
  assert.equal(restarted.pending().length, 0);
  assert.equal(store.data.size, 0);
});

test('outbox: a rejected write is dropped and reported', async () => {
  const errors: unknown[] = [];
  const box = new Outbox(memory(), 'k', async () => Promise.reject(new Error('denied')), (e) => errors.push(e));
  await box.write('tasks/1', {});
  await tick();
  assert.equal(errors.length, 1);
  assert.equal(box.pending().length, 0);
});

test('overlay: pending saves and deletes apply over server data', () => {
  const pending: Entry[] = [{ path: 'tasks/a', data: null, seq: 1 }, { path: 'tasks/b', data: { title: 'B' }, seq: 2 }, { path: 'notes/c', data: {}, seq: 3 }];
  assert.deepEqual(overlay([{ id: 'a' }], pending, 'tasks'), [{ id: 'b', title: 'B' }]);
});
