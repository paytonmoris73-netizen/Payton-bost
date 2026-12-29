import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, createUserWithEmailAndPassword, onAuthStateChanged,
  signInWithEmailAndPassword, signOut,
} from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore,
  query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';
import { toDateKey, weekKey } from '@/domain/dates';
import { makeCode, normalizeCode } from '@/domain/validation';
import type { Circle, Completion, Member, Reaction } from '@/domain/types';
import { authFor } from './firebaseAuth';
import type { Backend, Me, SyncedState } from './types';

type Config = { apiKey: string; projectId: string; appId: string; [key: string]: string | undefined };

export const createFirebaseBackend = (config: Config, emulatorHost?: string): Backend => {
  const app = initializeApp(config);
  const auth = authFor(app);
  const db = getFirestore(app);
  const functions = getFunctions(app);
  if (emulatorHost) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulatorHost, 8080);
    connectFunctionsEmulator(functions, emulatorHost, 5001);
  }

  const memberRef = (circleId: string, uid: string) => doc(db, 'circle_members', `${circleId}_${uid}`);
  const freshMember = (me: Me, circleId: string, code: string) => ({
    circleId, uid: me.uid, name: me.name, color: me.color, code,
    weekKey: weekKey(toDateKey()), weekCount: 0,
  });

  const load = async (circleId: string): Promise<Circle> => {
    const [circle, members, reactions] = await Promise.all([
      getDoc(doc(db, 'circles', circleId)),
      getDocs(query(collection(db, 'circle_members'), where('circleId', '==', circleId))),
      getDocs(collection(db, 'circles', circleId, 'reactions')),
    ]);
    const data = circle.data();
    if (!data) throw new Error('That Circle no longer exists.');
    return {
      id: circleId,
      name: data.name,
      appearance: data.appearance,
      code: data.code,
      ownerId: data.ownerId,
      createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
      weekly: data.weekly ?? undefined,
      members: members.docs.map((d) => d.data() as Member),
      reactions: reactions.docs.map((d) => ({ id: d.id, ...d.data() }) as Reaction),
    };
  };

  return {
    mode: 'firebase',
    auth: {
      onChange: (listener) =>
        onAuthStateChanged(auth, (u) => listener(u ? { uid: u.uid, email: u.email ?? '' } : null)),
      signUp: async (email, password) => void (await createUserWithEmailAndPassword(auth, email, password)),
      signIn: async (email, password) => void (await signInWithEmailAndPassword(auth, email, password)),
      signOut: () => signOut(auth),
      deleteAccount: async () => {
        await httpsCallable(functions, 'deleteAccount')();
        await signOut(auth);
      },
    },
    sync: {
      saveUser: async (uid, data) => {
        const ref = doc(db, 'users', uid);
        const existing = await getDoc(ref);
        // ageBand is write-once (see rules), so keep whatever was recorded first.
        const ageBand = existing.data()?.ageBand ?? data.ageBand;
        await setDoc(ref, { ...data, ageBand, updatedAt: serverTimestamp() }, { merge: true });
      },
      publishProfile: (uid, profile) =>
        profile ? setDoc(doc(db, 'public_profiles', uid), profile) : deleteDoc(doc(db, 'public_profiles', uid)),
      pushCompletion: (uid, c) => setDoc(doc(db, 'completions', `${uid}_${c.id}`), { ...c, uid, createdAt: serverTimestamp() }),
      pullState: async (uid) => ((await getDoc(doc(db, 'users', uid, 'private', 'state'))).data() as SyncedState) ?? null,
      // JSON round-trip drops `undefined`, which Firestore refuses.
      pushState: (uid, state) => setDoc(doc(db, 'users', uid, 'private', 'state'), JSON.parse(JSON.stringify(state))),
      pullUnlocked: async (uid) => {
        const snap = await getDocs(query(collection(db, 'user_achievements'), where('uid', '==', uid)));
        return Object.fromEntries(snap.docs.map((d) => [d.data().achievementId as string, d.data().unlockedAt as number]));
      },
      pullBlocked: async (uid) => {
        const snap = await getDocs(query(collection(db, 'blocked_users'), where('ownerId', '==', uid)));
        return snap.docs.map((d) => ({ uid: d.data().targetUid as string, name: d.data().name as string }));
      },
      pullCompletions: async (uid) => {
        const snap = await getDocs(query(collection(db, 'completions'), where('uid', '==', uid)));
        return snap.docs.map((d) => {
          const { uid: _uid, createdAt: _createdAt, ...completion } = d.data();
          return completion as Completion;
        });
      },
    },
    circles: {
      list: async (me) => {
        const mine = await getDocs(query(collection(db, 'circle_members'), where('uid', '==', me.uid)));
        return Promise.all(mine.docs.map((d) => load(d.data().circleId)));
      },
      create: async (me, input) => {
        const ref = doc(collection(db, 'circles'));
        const code = makeCode();
        const batch = writeBatch(db);
        batch.set(ref, { name: input.name.trim(), appearance: input.appearance, code, ownerId: me.uid, createdAt: serverTimestamp() });
        batch.set(doc(db, 'invites', code), { circleId: ref.id, ownerId: me.uid });
        batch.set(memberRef(ref.id, me.uid), freshMember(me, ref.id, code));
        await batch.commit();
        return load(ref.id);
      },
      join: async (me, raw) => {
        const code = normalizeCode(raw);
        const invite = await getDoc(doc(db, 'invites', code));
        const circleId = invite.data()?.circleId as string | undefined;
        if (!circleId) throw new Error('No Circle matches that code.');
        const mine = await getDocs(query(collection(db, 'circle_members'), where('uid', '==', me.uid)));
        if (!mine.docs.some((d) => d.data().circleId === circleId))
          await setDoc(memberRef(circleId, me.uid), freshMember(me, circleId, code));
        return load(circleId);
      },
      startWeekly: async (_me, circle, weeklyId) => {
        await updateDoc(doc(db, 'circles', circle.id), { weekly: { weeklyId, weekKey: weekKey(toDateKey()) } });
        return load(circle.id);
      },
      react: async (me, circle, to, kind) => {
        await setDoc(doc(db, 'circles', circle.id, 'reactions', `${me.uid}_${to}`), { from: me.uid, to, kind, at: Date.now() });
        return load(circle.id);
      },
      leave: (me, circle) => deleteDoc(memberRef(circle.id, me.uid)),
      report: async (me, input) => {
        await setDoc(doc(collection(db, 'reports')), { ...input, reporterId: me.uid, createdAt: serverTimestamp() });
      },
      setBlocked: (me, target, blocked) => {
        const ref = doc(db, 'blocked_users', `${me.uid}_${target.uid}`);
        return blocked
          ? setDoc(ref, { ownerId: me.uid, targetUid: target.uid, name: target.name, createdAt: serverTimestamp() })
          : deleteDoc(ref);
      },
    },
  };
};
