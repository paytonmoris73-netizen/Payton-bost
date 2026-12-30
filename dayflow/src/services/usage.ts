import { doc, increment, setDoc } from 'firebase/firestore';
import { useCallback } from 'react';
import { usePrefs, useSession } from '@/state/session';
import { firebase } from './firebase';

export type UsageEvent = 'upgradeViewed' | 'upgradeTapped' | 'plusFeatureTapped' | 'adTapped';

/** Counts only, only if the person switched it on, kept under their own account. */
export function useTrack() {
  const uid = useSession().user?.uid;
  const on = usePrefs().prefs.analytics;
  return useCallback(
    (event: UsageEvent) => {
      if (!firebase || !uid || !on) return;
      // Queued by Firestore when offline; losing a count is harmless.
      void setDoc(doc(firebase.db, 'users', uid, 'metrics', 'usage'), { [event]: increment(1), lastAt: Date.now() }, { merge: true }).catch(() => {});
    },
    [uid, on],
  );
}

/** A rating is something the person chooses to send, so it doesn't depend on the switch. */
export const sendRating = (uid: string, rating: number) => setDoc(doc(firebase!.db, 'users', uid, 'metrics', 'usage'), { rating, lastAt: Date.now() }, { merge: true });
