import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { planOf } from '@/logic/entitlement';
import { firebase } from '@/services/firebase';

export const planKey = (uid: string) => `dayflow:plan:${uid}`;

/**
 * The signed-in user's plan. The last record the server sent is kept for offline use; it still expires
 * on its own date. Editing that copy would only change what this device shows.
 */
export function usePlanState(uid: string | undefined) {
  const [held, setHeld] = useState<{ uid: string; record: unknown } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!firebase || !uid) return;
    let fromServer = false;
    void AsyncStorage.getItem(planKey(uid)).then((raw) => {
      if (!fromServer && raw) setHeld({ uid, record: JSON.parse(raw) });
    });
    const stop = onSnapshot(
      doc(firebase.db, 'entitlements', uid),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache) return;
        fromServer = true;
        const record = snap.data() ?? null;
        setHeld({ uid, record });
        setNow(Date.now());
        void AsyncStorage.setItem(planKey(uid), JSON.stringify(record));
      },
      () => {}, // Unreadable means Free until it can be read.
    );
    // Notice an expiry while the app stays open.
    const tick = setInterval(() => setNow(Date.now()), 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setNow(Date.now()));
    return () => {
      stop();
      clearInterval(tick);
      sub.remove();
    };
  }, [uid]);

  const known = !!held && held.uid === uid;
  const plan = planOf(known ? held.record : null, now);
  return { ...plan, known };
}
