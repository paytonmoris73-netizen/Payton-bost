import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const task = { title: 'Homework', priority: 'high', due: '2026-12-29', category: 'School', done: false, completedAt: null, createdAt: 1 };

test('firestore rules', async (t) => {
  const env = await initializeTestEnvironment({ projectId: 'demo-dayflow', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  const alice = env.authenticatedContext('alice').firestore();
  const mallory = env.authenticatedContext('mallory').firestore();
  const anon = env.unauthenticatedContext().firestore();

  await t.test('owner can create, read and delete', async () => {
    await assertSucceeds(setDoc(doc(alice, 'users/alice/tasks/1'), task));
    await assertSucceeds(getDoc(doc(alice, 'users/alice/tasks/1')));
    await assertSucceeds(getDocs(collection(alice, 'users/alice/tasks')));
  });
  await t.test('others and signed-out users get nothing', async () => {
    for (const db of [mallory, anon]) {
      await assertFails(getDoc(doc(db, 'users/alice/tasks/1')));
      await assertFails(getDocs(collection(db, 'users/alice/tasks')));
      await assertFails(setDoc(doc(db, 'users/alice/tasks/2'), task));
      await assertFails(deleteDoc(doc(db, 'users/alice/tasks/1')));
      await assertFails(getDoc(doc(db, 'users/alice')));
    }
  });
  await t.test('malformed data is rejected', async () => {
    await assertFails(setDoc(doc(alice, 'users/alice/tasks/3'), { ...task, admin: true }));
    await assertFails(setDoc(doc(alice, 'users/alice/tasks/3'), { ...task, priority: 'x'.repeat(41) }));
    await assertFails(setDoc(doc(alice, 'users/alice/tasks/3'), { ...task, title: 'x'.repeat(201) }));
  });
  await t.test('unknown paths are denied', async () => {
    await assertFails(setDoc(doc(alice, 'public/1'), { a: 1 }));
    await assertFails(setDoc(doc(alice, 'users/alice/secrets/1'), { a: 1 }));
  });
  await t.test('every document shape the app writes is accepted', async () => {
    await assertSucceeds(setDoc(doc(alice, 'users/alice'), { name: 'A', email: 'a@example.com', focus: [], onboarded: true, accent: 'blue', dailyReminder: false, createdAt: 1 }));
    await assertSucceeds(setDoc(doc(alice, 'users/alice/events/1'), { title: 'E', description: '', date: '2026-12-29', start: '15:00', end: '16:00', repeat: 'weekly', until: null, skipped: [], color: '#5B7CFA', createdAt: 1 }));
    await assertSucceeds(setDoc(doc(alice, 'users/alice/notes/1'), { title: 'N', body: '', folder: '', pinned: false, updatedAt: 1, createdAt: 1 }));
    await assertSucceeds(setDoc(doc(alice, 'users/alice/routines/1'), { title: 'R', doneOn: ['2026-12-29'], createdAt: 1 }));
  });
  await t.test('new private collections are owner-only', async () => {
    const docs = {
      reminders: { title: 'R', date: '2026-12-29', time: '09:00', repeat: 'none', done: false, createdAt: 1 },
      projects: { title: 'P', description: '', due: null, createdAt: 1 },
      notifications: { kind: 'task', sourceId: 'x', title: 'T', body: '', at: 1, read: false },
      tasks: { ...task, description: '', notes: '', projectId: null, subtasks: [], repeat: 'weekly', remindAt: '09:00', seriesId: 'a' },
      routines: { title: 'R', doneOn: [], createdAt: 1, steps: [], days: [1], time: '07:00', duration: 10, remind: true, status: 'paused', log: {} },
    };
    for (const [name, data] of Object.entries(docs)) {
      await assertSucceeds(setDoc(doc(alice, `users/alice/${name}/9`), data));
      await assertFails(getDoc(doc(mallory, `users/alice/${name}/9`)));
    }
  });

  await t.test('conversations are private, bounded and well formed', async () => {
    const chat = { title: 'Plan', createdAt: 1, updatedAt: 2, messages: [{ id: 'm', role: 'user', text: 'hi', at: 1 }] };
    await assertSucceeds(setDoc(doc(alice, 'users/alice/chats/1'), chat));
    await assertFails(getDoc(doc(mallory, 'users/alice/chats/1')));
    await assertFails(getDocs(collection(mallory, 'users/alice/chats')));
    await assertFails(setDoc(doc(mallory, 'users/alice/chats/2'), chat));
    await assertFails(setDoc(doc(alice, 'users/alice/chats/3'), { ...chat, extra: 1 }));
    await assertFails(setDoc(doc(alice, 'users/alice/chats/4'), { ...chat, messages: Array(101).fill({ id: 'm' }) }));
    await assertSucceeds(setDoc(doc(alice, 'users/alice/notifications/b'), { kind: 'briefing', sourceId: 'morning', title: 'T', body: '', at: 1, read: false }));
    await assertSucceeds(deleteDoc(doc(alice, 'users/alice/chats/1')));
  });

  const verified = (uid: string, email: string, ok = true) => env.authenticatedContext(uid, { email, email_verified: ok }).firestore();
  const owner = verified('alice', 'alice@example.com');
  const bob = verified('bob', 'bob@example.com');
  const squatter = verified('eve', 'bob@example.com', false); // signed up with Bob's address, never verified
  const eve = verified('eve', 'eve@example.com');
  const list = { title: 'Groceries', ownerId: 'alice', members: ['alice'], roles: {}, names: { alice: 'Alice' }, items: {}, createdAt: 1 };
  const invite = { listId: 'L', listTitle: 'Groceries', fromId: 'alice', fromName: 'Alice', to: 'bob@example.com', role: 'editor', createdAt: 1 };
  const join = (db: typeof bob, uid: string, role: string) =>
    updateDoc(doc(db, 'lists/L'), { members: arrayUnion(uid), [`roles.${uid}`]: role, [`names.${uid}`]: 'x' });

  await t.test('lists are private until the owner invites', async () => {
    await assertSucceeds(setDoc(doc(owner, 'lists/L'), list));
    await assertFails(getDoc(doc(bob, 'lists/L')));
    await assertFails(getDocs(collection(bob, 'lists')));
    await assertFails(join(bob, 'bob', 'editor'));
    await assertFails(setDoc(doc(bob, 'lists/M'), list)); // can't create in someone else's name
    await assertFails(setDoc(doc(owner, 'lists/N'), { ...list, members: ['alice', 'bob'] })); // or add people directly
    await assertFails(updateDoc(doc(owner, 'lists/L'), { members: arrayUnion('bob') }));
    await assertFails(setDoc(doc(bob, 'invites/L_bob@example.com'), { ...invite, fromId: 'bob' }));
  });
  await t.test('an owner can find and withdraw invitations for a deleted list', async () => {
    await assertSucceeds(getDocs(query(collection(owner, 'invites'), where('fromId', '==', 'alice'), where('listId', '==', 'L'))));
    await assertFails(getDocs(query(collection(bob, 'invites'), where('fromId', '==', 'alice'), where('listId', '==', 'L'))));
  });
  await t.test('only the verified invitee can accept, with the offered role', async () => {
    await assertSucceeds(setDoc(doc(owner, 'invites/L_bob@example.com'), invite));
    await assertFails(getDoc(doc(squatter, 'invites/L_bob@example.com')));
    await assertFails(join(squatter, 'eve', 'editor'));
    await assertFails(join(eve, 'eve', 'editor'));
    await assertSucceeds(getDocs(query(collection(bob, 'invites'), where('to', '==', 'bob@example.com'))));
    const batch = writeBatch(bob);
    batch.update(doc(bob, 'lists/L'), { members: arrayUnion('bob'), 'roles.bob': 'editor', 'names.bob': 'Bob' });
    batch.delete(doc(bob, 'invites/L_bob@example.com'));
    await assertSucceeds(batch.commit());
    await assertSucceeds(getDocs(query(collection(bob, 'lists'), where('members', 'array-contains', 'bob'))));
  });
  await t.test('editors change items only; private data stays private', async () => {
    await assertSucceeds(updateDoc(doc(bob, 'lists/L'), { 'items.i1': { title: 'Milk', done: false, createdAt: 2, by: 'bob' } }));
    await assertFails(updateDoc(doc(bob, 'lists/L'), { title: 'Mine now' }));
    await assertFails(updateDoc(doc(bob, 'lists/L'), { ownerId: 'bob' }));
    await assertFails(updateDoc(doc(bob, 'lists/L'), { members: arrayUnion('eve') }));
    await assertFails(deleteDoc(doc(bob, 'lists/L')));
    await assertFails(getDocs(collection(bob, 'users/alice/notes')));
    await assertFails(getDocs(collection(bob, 'users/alice/events')));
  });
  await t.test('viewers cannot edit; removed members lose access', async () => {
    await assertSucceeds(setDoc(doc(owner, 'invites/L_eve@example.com'), { ...invite, to: 'eve@example.com', role: 'viewer' }));
    await assertFails(join(eve, 'eve', 'editor'));
    await assertSucceeds(join(eve, 'eve', 'viewer'));
    await assertFails(updateDoc(doc(eve, 'lists/L'), { 'items.i1.done': true }));
    await assertSucceeds(updateDoc(doc(eve, 'lists/L'), { members: arrayRemove('eve'), 'roles.eve': deleteField(), 'names.eve': deleteField() }));
    await assertSucceeds(updateDoc(doc(owner, 'lists/L'), { members: arrayRemove('bob'), 'roles.bob': deleteField(), 'names.bob': deleteField() }));
    await assertFails(getDoc(doc(bob, 'lists/L')));
    await assertFails(updateDoc(doc(bob, 'lists/L'), { 'items.i1.done': true }));
  });
  await t.test('nobody can grant themselves Plus', async () => {
    const record = { plan: 'plus', period: 'annual', store: 'manual', expiresAt: 4102444800000, willRenew: true };
    const me = env.authenticatedContext('alice').firestore();
    await assertFails(setDoc(doc(me, 'entitlements/alice'), record));
    await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'entitlements/alice'), record); });
    await assertSucceeds(getDoc(doc(me, 'entitlements/alice')));
    await assertFails(updateDoc(doc(me, 'entitlements/alice'), { expiresAt: 5000000000000 }));
    await assertFails(getDoc(doc(env.authenticatedContext('bob').firestore(), 'entitlements/alice')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'entitlements/alice')));
    await assertSucceeds(deleteDoc(doc(me, 'entitlements/alice')));
  });
  await t.test('usage counts are private numbers under fixed names', async () => {
    const me = env.authenticatedContext('alice').firestore();
    await assertSucceeds(setDoc(doc(me, 'users/alice/metrics/usage'), { upgradeViewed: 1, lastAt: 1 }, { merge: true }));
    await assertSucceeds(setDoc(doc(me, 'users/alice/metrics/usage'), { rating: 4, lastAt: 2 }, { merge: true }));
    await assertFails(setDoc(doc(me, 'users/alice/metrics/usage'), { note: 'private text' }, { merge: true }));
    await assertFails(setDoc(doc(me, 'users/alice/metrics/usage'), { rating: 9 }, { merge: true }));
    await assertFails(setDoc(doc(me, 'users/alice/metrics/other'), { rating: 4 }));
    await assertFails(getDoc(doc(env.authenticatedContext('bob').firestore(), 'users/alice/metrics/usage')));
  });
  await env.cleanup();
});
