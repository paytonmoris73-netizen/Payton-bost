import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { firebase } from '@/services/firebase';
import { accents } from '@/theme/tokens';
import type { Profile } from '@/types';
import { errorMessage } from '@/logic/validation';
import { useToast } from '@/components/ui/Toast';

interface Session {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  saveProfile: (patch: Partial<Profile>) => void;
}

const Ctx = createContext<Session | null>(null);
export const useSession = () => useContext(Ctx)!;
export const useAccent = () => accents[useContext(Ctx)?.profile?.accent ?? 'blue'];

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

  useEffect(() => {
    if (!firebase || !user) return;
    let live = true;
    let fromServer = false;
    const ref = doc(firebase.db, 'users', user.uid);
    void AsyncStorage.getItem(profileKey(user.uid)).then((raw) => {
      if (live && !fromServer && raw) setProfile(JSON.parse(raw));
    });
    const stop = onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.exists()) {
          fromServer = true;
          const next = { ...defaults(user), ...(snap.data() as Partial<Profile>) };
          setProfile(next);
          void AsyncStorage.setItem(profileKey(user.uid), JSON.stringify(next));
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
      stop();
    };
  }, [user, toast]);

  const saveProfile = useCallback(
    (patch: Partial<Profile>) => {
      if (!firebase || !user || !profile) return;
      const next = { ...profile, ...patch };
      setProfile(next);
      void AsyncStorage.setItem(profileKey(user.uid), JSON.stringify(next));
      setDoc(doc(firebase.db, 'users', user.uid), next).catch((e) => toast(errorMessage(e)));
    },
    [user, profile, toast],
  );

  const loading = !authReady || (!!user && !profile);
  const value = useMemo(() => ({ user, profile, loading, saveProfile }), [user, profile, loading, saveProfile]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
