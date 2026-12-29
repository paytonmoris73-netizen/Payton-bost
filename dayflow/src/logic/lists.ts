import type { ListItem, Role, SharedList } from '../types';

export const newList = (id: string, title: string, uid: string, name: string): SharedList => ({
  id, title: title.trim().slice(0, 100), ownerId: uid, members: [uid], roles: {}, names: { [uid]: name.slice(0, 100) }, items: {}, createdAt: Date.now(),
});

export const roleOf = (list: SharedList, uid: string): Role | 'owner' => (list.ownerId === uid ? 'owner' : (list.roles[uid] ?? 'viewer'));

export const addItem = (list: SharedList, id: string, title: string, by: string, createdAt = Date.now()): SharedList => ({
  ...list,
  items: { ...list.items, [id]: { title: title.trim().slice(0, 200), done: false, createdAt, by } },
});

/** Open items first, in the order added. Skips anything malformed another client might write. */
export const sortedItems = (list: SharedList): [string, ListItem][] =>
  Object.entries(list.items ?? {})
    .filter(([, i]) => typeof i?.title === 'string')
    .sort(([, a], [, b]) => Number(a.done) - Number(b.done) || a.createdAt - b.createdAt);
