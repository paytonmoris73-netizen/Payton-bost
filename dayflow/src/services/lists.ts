/** Sharing actions. These change who can see data, so they need a live connection (never queued). */
import { sendEmailVerification } from 'firebase/auth';
import { arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDocs, onSnapshot, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { isEmail } from '@/logic/validation';
import type { Invite, Role, SharedList } from '@/types';
import { firebase } from './firebase';

function ready() {
  if (!firebase?.auth.currentUser) throw new Error('You are signed out.');
  return { db: firebase.db, user: firebase.auth.currentUser };
}

/** Firestore write promises never settle offline; give up with a clear message instead. */
function online<T>(work: Promise<T>): Promise<T> {
  return Promise.race([work, new Promise<T>((_, no) => setTimeout(() => no(new Error('Sharing needs a connection. Try again when you’re online.')), 8000))]);
}

export async function invite(list: SharedList, email: string, role: Role) {
  const { db, user } = ready();
  const to = email.trim().toLowerCase();
  if (!isEmail(to)) throw new Error('Enter a valid email address.');
  if (to === user.email?.toLowerCase()) throw new Error('That’s your own address.');
  const data: Omit<Invite, 'id'> = { listId: list.id, listTitle: list.title, fromId: user.uid, fromName: (user.displayName || user.email || 'Someone').slice(0, 100), to, role, createdAt: Date.now() };
  await online(setDoc(doc(db, 'invites', `${list.id}_${to}`), data));
}

/** Best effort: an invitation to a deleted list can't be accepted anyway. */
export async function cancelInvitesFor(listId: string) {
  const { db, user } = ready();
  const sent = await online(getDocs(query(collection(db, 'invites'), where('fromId', '==', user.uid), where('listId', '==', listId))));
  await Promise.all(sent.docs.map((d) => deleteDoc(d.ref)));
}

export const cancelInvite = (id: string) => online(deleteDoc(doc(ready().db, 'invites', id)));

export async function acceptInvite(i: Invite) {
  const { db, user } = ready();
  await user.getIdToken(true); // picks up a just-verified email
  const batch = writeBatch(db);
  batch.update(doc(db, 'lists', i.listId), {
    members: arrayUnion(user.uid),
    [`roles.${user.uid}`]: i.role,
    [`names.${user.uid}`]: (user.displayName || user.email || 'Member').slice(0, 100),
  });
  batch.delete(doc(db, 'invites', i.id));
  await online(batch.commit());
}

/** Owner removes someone, or a member leaves. */
export const removeMember = (listId: string, uid: string) =>
  online(updateDoc(doc(ready().db, 'lists', listId), { members: arrayRemove(uid), [`roles.${uid}`]: deleteField(), [`names.${uid}`]: deleteField() }));

const toInvites = (next: (i: Invite[]) => void) => (snap: { docs: { id: string; data(): unknown }[] }) => next(snap.docs.map((d) => ({ ...(d.data() as Invite), id: d.id })));

export function watchSentInvites(listId: string, next: (i: Invite[]) => void) {
  const { db, user } = ready();
  return onSnapshot(query(collection(db, 'invites'), where('fromId', '==', user.uid), where('listId', '==', listId)), toInvites(next), () => next([]));
}

export function watchMyInvites(next: (i: Invite[]) => void) {
  const { db, user } = ready();
  if (!user.emailVerified) return () => {};
  return onSnapshot(query(collection(db, 'invites'), where('to', '==', user.email!.toLowerCase())), toInvites(next), () => next([]));
}

export const emailVerified = () => !!firebase?.auth.currentUser?.emailVerified;
export const sendVerification = () => online(sendEmailVerification(ready().user));
export async function refreshVerification() {
  const { user } = ready();
  await online(user.reload());
  await user.getIdToken(true);
  return user.emailVerified;
}
