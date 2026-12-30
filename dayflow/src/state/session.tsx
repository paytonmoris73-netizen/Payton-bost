import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { firebase } from '@/services/firebase';
import { accents, type AccentName } from '@/theme/tokens';
import { usePlanState } from './usePlanState';
import type { Prefs, Profile } from '@/types';
import { prefsOf } from '@/logic/prefs';
import { errorMessage } from '@/logic/validation';
import type { Doc } from '@/logic/merge';
import { Outbox } from '@/services/outbox';
import { send } from '@/services/sync';
import { useToast } from '@/components/ui/Toast';

interface Session {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  saveProfile: (patch: Partial<Profile>) => void;
  plan: ReturnType<typeof usePlanState>;
}

const Ctx = createContext<Session | null>(null);
export const useSession = () => useContext(Ctx)!;
export const FREE_ACCENTS: AccentName[] = ['blue', 'violet'];
/** A Plus theme falls back to blue when Plus ends; the choice is kept for if it returns. */
export function useAccent() {
  const session = useContext(Ctx);
  const chosen = session?.profile?.accent ?? 'blue';
  return accents[session?.plan.plus || FREE_ACCENTS.includes(chosen) ? chosen : 'blue'];
}
export const usePlan = () => useSession().plan;

export function usePrefs() {
  const { profile, saveProfile } = useSession();
  const prefs = useMemo(() => prefsOf(profile), [profile]);
  const savePrefs = useCallback((patch: Partial<Prefs>) => saveProfile({ prefs: { ...profile?.prefs, ...patch } }), [profile, saveProfile]);
  return { prefs, savePrefs };
}

export const profileKey = (uid: string) => `dayflow:profile:${uid}`;

const defaults = (user: User): Profile => ({
  name: user.displayName ?? '',
  email: user.email ?? '',
  focus: [],
  onboarded: false,
  accent: 'blue',
  dailyReminder: false,
  createdAt: Date.now(),
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authReady, setAuthReady] = useState(!firebase);

  useEffect(() => {
    if (!firebase) return;
    return onAuthStateChanged(firebase.auth, (next) => {
      setProfile(null);
      setUser(next);
      setAuthReady(true);
    });
  }, []);

  const box = useRef<Outbox | null>(null);

  useEffect(() => {
    if (!firebase || !user) return;
    let live = true;
    let fromServer = false;
    let server: Profile | null = null;
    const ref = doc(firebase.db, 'users', user.uid);
    const show = (p: Profile) => {
      setProfile(p);
      void AsyncStorage.setItem(profileKey(user.uid), JSON.stringify(p));
    };
    // Settings changed offline are queued like any other edit.
    const queue = new Outbox(AsyncStorage, `dayflow:outbox-profile:${user.uid}`, {
      send,
      committed: (_e, result) => {
        if (result.data && live) show((server = { ...defaults(user), ...(result.data as unknown as Profile) }));
      },
      rejected: (_e, e) => toast(`Not saved: ${errorMessage(e)}`),
    });
    box.current = queue;
    queue.start();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && void queue.flush());
    void AsyncStorage.getItem(profileKey(user.uid)).then((raw) => {
      if (live && !fromServer && raw) setProfile(JSON.parse(raw));
    });
    const stop = onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.exists()) {
          if (snap.metadata.fromCache) return;
          fromServer = true;
          server = { ...defaults(user), ...(snap.data() as Partial<Profile>) };
          const queued = queue.pending()[0]?.data as unknown as Profile | undefined;
          show(queued ?? server);
          void queue.flush();
        } else if (!snap.metadata.fromCache && !fromServer) {
          // Confirmed by the server that this is a new account.
          fromServer = true;
          const fresh = defaults(user);
          // updateProfile() after sign-up lands after this listener, so read the name again.
          fresh.name = firebase!.auth.currentUser?.displayName ?? fresh.name;
          setProfile(fresh);
          setDoc(ref, fresh).catch((e) => toast(errorMessage(e)));
        }
      },
      (e) => toast(errorMessage(e)),
    );
    return () => {
      live = false;
      sub.remove();
      stop();
      queue.stop();
      box.current = null;
    };
  }, [user, toast]);

  const saveProfile = useCallback(
    (patch: Partial<Profile>) => {
      if (!user) return;
      setProfile((current) => {
        if (!current) return current;
        const next = { ...current, ...patch };
        void AsyncStorage.setItem(profileKey(user.uid), JSON.stringify(next));
        void box.current?.write(`users/${user.uid}`, next as unknown as Doc, current as unknown as Doc);
        return next;
      });
    },
    [user],
  );

  const plan = usePlanState(user?.uid);
  const loading = !authReady || (!!user && !profile);
  const value = useMemo(() => ({ user, profile, loading, saveProfile, plan }), [user, profile, loading, saveProfile, plan.plus, plan.state, plan.until, plan.known]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
