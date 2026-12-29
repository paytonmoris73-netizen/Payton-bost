// DEMO DATA LAYER: used when no Firebase credentials are configured.
// Everything stays on this device; no account, no network, no other people.
import { toDateKey, weekKey } from '@/domain/dates';
import { makeCode, normalizeCode } from '@/domain/validation';
import type { Circle, Member } from '@/domain/types';
import type { Backend, CircleService, Me } from './types';

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const member = (me: Me): Member => ({ uid: me.uid, name: me.name, color: me.color, weekKey: weekKey(toDateKey()), weekCount: 0 });

export class NotConfiguredError extends Error {}

export const createDemoCircles = (read: () => Circle[]): CircleService => ({
  list: async () => read(),
  create: async (me, input) => ({
    id: `demo-${uid()}`,
    name: input.name.trim(),
    appearance: input.appearance,
    code: makeCode(),
    ownerId: me.uid,
    createdAt: Date.now(),
    members: [member(me)],
    reactions: [],
  }),
  join: async (_me, code) => {
    const found = read().find((c) => c.code === normalizeCode(code));
    if (found) return found;
    throw new NotConfiguredError(
      'Demo mode can’t reach other devices, so this code can’t be looked up. Connect Firebase to join Circles from friends.',
    );
  },
  startWeekly: async (_me, circle, weeklyId) => ({ ...circle, weekly: { weeklyId, weekKey: weekKey(toDateKey()) } }),
  react: async (me, circle, to, kind) => ({
    ...circle,
    reactions: [
      // One reaction per person per teammate; a new one replaces the old.
      ...circle.reactions.filter((r) => !(r.from === me.uid && r.to === to)),
      { id: uid(), from: me.uid, to, kind, at: Date.now() },
    ],
  }),
  leave: async () => {},
  report: async () => {},
  setBlocked: async () => {},
});

export const createDemoBackend = (read: () => Circle[]): Backend => ({
  mode: 'demo',
  auth: null,
  sync: null,
  circles: createDemoCircles(read),
});

/** Clearly-labelled stand-ins so Circle screens can be previewed in demo mode. */
export const sampleMembers = (): Member[] => {
  const week = weekKey(toDateKey());
  return [
    { uid: 'sample-a', name: 'Sample Ari', color: 1, weekKey: week, weekCount: 2, sample: true },
    { uid: 'sample-b', name: 'Sample Bo', color: 3, weekKey: week, weekCount: 1, sample: true },
  ];
};
