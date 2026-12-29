import { doc, runTransaction } from 'firebase/firestore';
import { merge, type Doc } from '@/logic/merge';
import { firebase } from './firebase';
import type { Entry, Sent } from './outbox';

/** Applies a queued change on top of whatever the server has now. */
export function send({ path, data, base }: Entry): Promise<Sent> {
  const ref = doc(firebase!.db, path);
  return runTransaction(firebase!.db, async (tx) => {
    const snap = await tx.get(ref);
    const theirs = snap.exists() ? (snap.data() as Doc) : null;
    // A reminder already delivered by another device stays as it is (it may be marked read).
    if (theirs && !base && data && path.includes('/notifications/')) return { data: theirs, conflicts: [] };
    const result = merge(base, data, theirs);
    if (result.data) tx.set(ref, result.data);
    else if (theirs) tx.delete(ref);
    return result;
  });
}
