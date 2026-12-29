/** Turns an approved action into writes, after checking it still makes sense and is allowed. */
import { addItem, newList, roleOf } from '../logic/lists';
import type { CalendarEvent, Collections, CollectionName, SharedList, Task } from '../types';
import type { Action, Context, Draft } from './types';

export type Write =
  | { [N in CollectionName]: { op: 'save'; name: N; item: Collections[N] } }[CollectionName]
  | { op: 'remove'; name: CollectionName; id: string }
  | { op: 'saveList'; list: SharedList }
  | { op: 'removeList'; id: string };

export class Refused extends Error {}
const no = (why: string): never => {
  throw new Refused(why);
};

const title = (s: string, max = 200) => s.trim().slice(0, max) || no('It needs a name first.');
const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
const isTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

function canEdit(c: Context, listId: string): SharedList {
  const list = c.lists.find((l) => l.id === listId) ?? no('That list isn’t available any more.');
  return roleOf(list, c.uid) === 'viewer' ? no('You can view that list but not change it.') : list;
}

const task = (id: string, c: Context, over: Partial<Task> & { title: string }): Task => ({
  id, priority: c.priorities[Math.floor(c.priorities.length / 2)].id, due: null, category: '', done: false, completedAt: null, createdAt: Date.now(), ...over,
});

function create(id: string, d: Draft, c: Context): Write[] {
  switch (d.kind) {
    case 'task':
      if ((d.due && !isDay(d.due)) || (d.remindAt && !isTime(d.remindAt))) no('That date or time isn’t valid.');
      return [{ op: 'save', name: 'tasks', item: task(id, c, {
        title: title(d.title), description: d.description.slice(0, 2000), due: d.due, remindAt: d.due ? d.remindAt : null, category: d.category.slice(0, 40),
        priority: c.priorities.some((p) => p.id === d.priority) ? d.priority : c.priorities[0].id,
        subtasks: d.subtasks.slice(0, 100).map((s, i) => ({ id: `${id}-${i}`, title: title(s), done: false })),
      }) }];
    case 'reminder':
      if (!isDay(d.date) || !isTime(d.time)) no('That date or time isn’t valid.');
      return [{ op: 'save', name: 'reminders', item: { id, title: title(d.title), date: d.date, time: d.time, repeat: d.repeat, done: false, createdAt: Date.now() } }];
    case 'event':
      if (!isDay(d.date) || !isTime(d.start) || !isTime(d.end) || d.end <= d.start) no('The event needs an end time after its start.');
      return [{ op: 'save', name: 'events', item: { id, title: title(d.title), description: '', date: d.date, start: d.start, end: d.end, repeat: 'none', until: null, skipped: [], color: '#4C6FE7', createdAt: Date.now() } }];
    case 'note':
      return [{ op: 'save', name: 'notes', item: { id, title: title(d.title), body: d.body.slice(0, 100000), folder: '', pinned: false, updatedAt: Date.now(), createdAt: Date.now() } }];
    case 'routine':
      return [{ op: 'save', name: 'routines', item: {
        id, title: title(d.title, 100), doneOn: [], createdAt: Date.now(), days: d.days, time: d.time, remind: false, status: 'active',
        steps: d.steps.slice(0, 50).map((s, i) => ({ id: `${id}-${i}`, title: title(s) })),
      } }];
    case 'project':
      return [
        { op: 'save', name: 'projects', item: { id, title: title(d.title, 100), description: '', due: null, createdAt: Date.now() } },
        ...d.tasks.slice(0, 30).map((t, i): Write => ({ op: 'save', name: 'tasks', item: task(`${id}-${i}`, c, { title: title(t), projectId: id, createdAt: Date.now() - i }) })),
      ];
    case 'list': {
      let list = newList(id, title(d.title, 100), c.uid, c.userName);
      d.items.slice(0, 300).forEach((item, i) => (list = addItem(list, `${id}-${i}`, title(item), c.uid, Date.now() + i)));
      return [{ op: 'saveList', list }];
    }
    case 'listItems': {
      let list = canEdit(c, d.listId);
      d.items.forEach((item, i) => (list = addItem(list, `${id}-${i}`, title(item), c.uid, Date.now() + i)));
      if (Object.keys(list.items).length > 300) no('That list is full.');
      return [{ op: 'saveList', list }];
    }
  }
}

/** The documents an action touches, for showing whether the server has them yet. */
export function targetsOf(action: Action): { name: CollectionName | 'lists'; id: string }[] {
  switch (action.type) {
    case 'create': {
      const d = action.draft;
      if (d.kind === 'list') return [{ name: 'lists', id: action.id }];
      if (d.kind === 'listItems') return [{ name: 'lists', id: d.listId }];
      return [{ name: `${d.kind}s` as CollectionName, id: action.id }];
    }
    case 'task':
      return [{ name: 'tasks', id: action.id }];
    case 'event':
      return [{ name: 'events', id: action.id }];
    case 'clearDone':
      return action.ids.map((id) => ({ name: 'tasks', id }));
    case 'delete':
      return action.target === 'listItem' ? [{ name: 'lists', id: action.listId! }] : [{ name: `${action.target}s` as CollectionName | 'lists', id: action.id }];
  }
}

export function writesFor(action: Action, c: Context): Write[] {
  switch (action.type) {
    case 'create':
      return create(action.id, action.draft, c);
    case 'task': {
      const t = c.tasks.find((x) => x.id === action.id) ?? no('That task no longer exists.');
      const next: Task = { ...t, ...action.patch };
      if ('done' in action.patch) next.completedAt = action.patch.done ? Date.now() : null;
      next.title = title(next.title);
      return [{ op: 'save', name: 'tasks', item: next }];
    }
    case 'event': {
      const e = c.events.find((x) => x.id === action.id) ?? no('That event no longer exists.');
      const next: CalendarEvent = { ...e, ...action.patch };
      if (next.end <= next.start) no('The event needs an end time after its start.');
      return [{ op: 'save', name: 'events', item: next }];
    }
    case 'clearDone':
      return c.tasks.filter((t) => t.done && action.ids.includes(t.id)).map((t) => ({ op: 'remove', name: 'tasks', id: t.id }));
    case 'delete': {
      const { target, id } = action;
      if (target === 'list') {
        const list = c.lists.find((l) => l.id === id) ?? no('That list isn’t available any more.');
        if (list.ownerId !== c.uid) no('Only the owner can delete a shared list. You can leave it from the list screen.');
        return [{ op: 'removeList', id }];
      }
      if (target === 'listItem') {
        const list = canEdit(c, action.listId!);
        if (!list.items[id]) no('That item is already gone.');
        const items = { ...list.items };
        delete items[id];
        return [{ op: 'saveList', list: { ...list, items } }];
      }
      const name = (`${target}s`) as 'tasks' | 'events' | 'notes' | 'reminders' | 'routines';
      if (!c[name].some((x) => x.id === id)) no('That item is already gone.');
      return [{ op: 'remove', name, id }];
    }
  }
}
