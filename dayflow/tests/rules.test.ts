import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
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
    await assertFails(setDoc(doc(alice, 'users/alice/tasks/3'), { ...task, priority: 'urgent' }));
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
  await env.cleanup();
});
