// Real client adapter against the Auth, Firestore and Functions emulators: npm run test:firebase
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, updateDoc, query, where } from 'firebase/firestore';
import { getApp } from 'firebase/app';
import { beforeAll, describe, expect, it } from 'vitest';
import { toDateKey, weekKey } from '@/domain/dates';
import type { Circle, Completion } from '@/domain/types';
import { createFirebaseBackend } from '@/services/firebase';
import type { Backend, Me } from '@/services/types';

const config = { apiKey: 'demo-key', projectId: 'demo-streakup', appId: 'demo-app' };
let backend: Backend;
let db: ReturnType<typeof getFirestore>;
const run = Date.now();

async function signUp(name: string, ageBand: 'teen' | 'adult' = 'adult'): Promise<Me> {
  const uidPromise = new Promise<string>((resolve) => {
    const stop = backend.auth!.onChange((a) => {
      if (a?.email === `${name}-${run}@example.test`) {
        resolve(a.uid);
        queueMicrotask(() => stop());
      }
    });
  });
  await backend.auth!.signUp(`${name}-${run}@example.test`, 'password123');
  const uid = await uidPromise;
  await backend.sync!.saveUser(uid, { ageBand, displayName: name, username: name, bio: '' });
  return { uid, name, color: 0, ageBand };
}
const signIn = (name: string) => backend.auth!.signIn(`${name}-${run}@example.test`, 'password123');

const completion = (circleIds: string[]): Completion => {
  const dateKey = toDateKey();
  return { id: `fo-read_${dateKey}`, challengeId: 'fo-read', title: 'Quiet Pages', category: 'focus', level: 'quick', minutes: 4, dateKey, at: Date.now(), circleIds };
};

async function eventually<T>(read: () => Promise<T>, ok: (v: T) => boolean): Promise<T> {
  for (let i = 0; i < 80; i++) {
    const value = await read();
    if (ok(value)) return value;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('timed out waiting for Cloud Function');
}

let ana: Me;
let ben: Me;
let circle: Circle;

beforeAll(async () => {
  backend = createFirebaseBackend(config, '127.0.0.1');
  db = getFirestore(getApp());
  ana = await signUp('ana');
}, 60_000);

describe('circles', () => {
  it('creates a circle and starts a weekly challenge', async () => {
    circle = await backend.circles.create(ana, { name: 'Morning crew', appearance: 1 });
    expect(circle.members).toHaveLength(1);
    circle = await backend.circles.startWeekly(ana, circle, 'w-five');
    expect(circle.weekly).toEqual({ weeklyId: 'w-five', weekKey: weekKey(toDateKey()) });
  });

  it('lets another account join by code, once, and react', async () => {
    ben = await signUp('ben', 'teen');
    const joined = await backend.circles.join(ben, circle.code.toLowerCase());
    expect(joined.members.map((m) => m.name).sort()).toEqual(['ana', 'ben']);
    expect((await backend.circles.join(ben, circle.code)).members).toHaveLength(2);
    const reacted = await backend.circles.react(ben, joined, ana.uid, 'cheer');
    expect(reacted.reactions).toMatchObject([{ from: ben.uid, to: ana.uid, kind: 'cheer' }]);
    await backend.circles.report(ben, { circleId: circle.id, targetUid: ana.uid, reason: 'Something else' });
  });

  it('refuses client-side tampering', async () => {
    // Signed in as ben.
    await expect(updateDoc(doc(db, 'circle_members', `${circle.id}_${ben.uid}`), { weekCount: 99 })).rejects.toThrow(/permission|PERMISSION/i);
    await expect(updateDoc(doc(db, 'circles', circle.id), { name: 'Taken over' })).rejects.toThrow();
    await expect(setDoc(doc(db, 'user_achievements', `${ben.uid}_consistency`), { uid: ben.uid, achievementId: 'consistency', unlockedAt: 1 })).rejects.toThrow();
    await expect(getDoc(doc(db, 'users', ana.uid))).rejects.toThrow();
    await expect(getDocs(collection(db, 'invites'))).rejects.toThrow();
    await expect(updateDoc(doc(db, 'users', ben.uid), { ageBand: 'adult' })).rejects.toThrow();
    const c = completion([]);
    await expect(setDoc(doc(db, 'completions', `${ana.uid}_${c.id}`), { ...c, uid: ana.uid, createdAt: serverTimestamp() })).rejects.toThrow();
    const old = { ...c, at: Date.now() - 40 * 86_400_000 };
    await expect(setDoc(doc(db, 'completions', `${ben.uid}_${old.id}`), { ...old, uid: ben.uid, createdAt: serverTimestamp() })).rejects.toThrow();
    await expect(addDoc(collection(db, 'challenges'), { authorId: ben.uid, status: 'approved', title: 'x', description: 'y' })).rejects.toThrow();
  });
});

describe('completions and server authority', () => {
  it('derives achievements and weekly counts in Cloud Functions', async () => {
    await backend.sync!.pushCompletion(ben.uid, completion([circle.id]));
    expect(await backend.sync!.pullCompletions(ben.uid)).toHaveLength(1);
    const unlocked = await eventually(() => backend.sync!.pullUnlocked(ben.uid), (u) => 'team_player' in u);
    expect(Object.keys(unlocked).sort()).toEqual(['first_step', 'team_player']);
    const [mine] = await eventually(() => backend.circles.list(ben), (list) => list[0].members.some((m) => m.weekCount === 1));
    expect(mine.members.find((m) => m.uid === ben.uid)?.weekCount).toBe(1);
    // Completions are immutable.
    await expect(deleteDoc(doc(db, 'completions', `${ben.uid}_${completion([]).id}`))).rejects.toThrow();
  });

  it('keeps points and streaks server-side and refuses client writes to them', async () => {
    const stats = await eventually(
      async () => (await getDoc(doc(db, 'user_stats', ben.uid))).data(),
      (data) => (data?.total ?? 0) >= 1,
    );
    expect(stats!.points).toBeGreaterThan(0);
    const rewards = await getDocs(query(collection(db, 'user_rewards'), where('uid', '==', ben.uid)));
    expect(rewards.docs.reduce((n, d) => n + d.data().points, 0)).toBe(stats!.points);
    await expect(setDoc(doc(db, 'user_stats', ben.uid), { points: 9999 })).rejects.toThrow();
    await expect(setDoc(doc(db, 'user_rewards', `${ben.uid}_x`), { uid: ben.uid, points: 9999 })).rejects.toThrow();
    await expect(setDoc(doc(db, 'public_profiles', ben.uid), { displayName: 'ben', username: 'ben', streak: 500 })).rejects.toThrow();
    await backend.sync!.publishProfile(ben.uid, { displayName: 'ben', username: 'ben', showStreak: true, achievements: ['fifty_strong'] });
    const shown = await eventually(
      async () => (await getDoc(doc(db, 'public_profiles', ben.uid))).data(),
      (data) => data?.streak !== undefined,
    );
    expect(shown).toMatchObject({ streak: stats!.current, achievements: [] });
  });

  it('round-trips synced settings and blocked users', async () => {
    const state = { rest: { history: [], dates: [toDateKey()] }, saved: ['fo-read'], custom: [], joinedWeekly: [], showcase: [], interests: [], timePref: 'ten' as const, active: [], drops: [], dismissed: [], feedback: {}, updatedAt: 5 };
    await backend.sync!.pushState(ben.uid, state);
    expect(await backend.sync!.pullState(ben.uid)).toEqual(state);
    await backend.circles.setBlocked(ben, { uid: ana.uid, name: 'ana' }, true);
    expect(await backend.sync!.pullBlocked(ben.uid)).toEqual([{ uid: ana.uid, name: 'ana' }]);
    await backend.circles.setBlocked(ben, { uid: ana.uid, name: 'ana' }, false);
    expect(await backend.sync!.pullBlocked(ben.uid)).toEqual([]);
  });

  it('keeps a blocked person out of the circle', async () => {
    await signIn('ana');
    const cat = await signUp('cat');
    await signIn('ana');
    await backend.circles.setBlocked(ana, { uid: cat.uid, name: 'cat' }, true);
    await signIn('cat');
    await expect(backend.circles.join(cat, circle.code)).rejects.toThrow();
  });

  it('hands a circle on when its creator leaves', async () => {
    await signIn('ana');
    const second = await backend.circles.create(ana, { name: 'Handover', appearance: 0 });
    await signIn('ben');
    const joined = await backend.circles.join(ben, second.code);
    await signIn('ana');
    await backend.circles.leave(ana, joined);
    await signIn('ben');
    await eventually(() => backend.circles.list(ben), (list) => list.some((c) => c.id === second.id && c.ownerId === ben.uid));
    await backend.circles.leave(ben, joined);
    await signIn('ana');
  }, 30_000);

  it('publishes only an opted-in profile and deletes an account completely', async () => {
    await signIn('ana');
    await backend.sync!.publishProfile(ana.uid, { displayName: 'ana', username: 'ana' });
    await signIn('ben');
    expect((await getDoc(doc(db, 'public_profiles', ana.uid))).data()).toEqual({ displayName: 'ana', username: 'ana' });
    await signIn('ana');
    await backend.auth!.deleteAccount();
    await signIn('ben');
    expect((await getDoc(doc(db, 'public_profiles', ana.uid))).exists()).toBe(false);
    expect(await backend.circles.list(ben)).toEqual([]);
  }, 30_000);
});
