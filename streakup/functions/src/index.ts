// Server authority for anything a user must not be able to write directly.
// Domain rules are imported from the app and bundled, so both sides agree.
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { onDocumentCreated, onDocumentDeleted, onDocumentUpdated, onDocumentWritten } from 'firebase-functions/v2/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { newlyUnlocked } from '../../src/domain/achievements';
import { dayNumber, toDateKey, weekKey } from '../../src/domain/dates';
import { emptyRest } from '../../src/domain/streaks';
import { isUnsafeText } from '../../src/domain/validation';
import { weeklyById, weeklyProgress } from '../../src/domain/weekly';
import type { Completion } from '../../src/domain/types';

initializeApp();
const db = getFirestore();

/** The claimed calendar day must sit within a day of the timestamp (time zones). */
const plausible = (c: Completion) => Math.abs(dayNumber(c.dateKey) - dayNumber(toDateKey(new Date(c.at)))) <= 1;

const completionsOf = async (uid: string) =>
  (await db.collection('completions').where('uid', '==', uid).get()).docs
    .map((d) => d.data() as Completion)
    .filter(plausible);

async function recount(circleId: string, uid: string, completions: Completion[]) {
  const circle = (await db.doc(`circles/${circleId}`).get()).data();
  const member = db.doc(`circle_members/${circleId}_${uid}`);
  if (!circle?.weekly || !(await member.get()).exists) return;
  const weekly = weeklyById(circle.weekly.weeklyId);
  if (!weekly) return;
  await member.update({ weekKey: circle.weekly.weekKey, weekCount: weeklyProgress(weekly, completions, circle.weekly.weekKey) });
}

async function award(uid: string) {
  const [completions, state, earned, memberships] = await Promise.all([
    completionsOf(uid),
    db.doc(`users/${uid}/private/state`).get(),
    db.collection('user_achievements').where('uid', '==', uid).get(),
    db.collection('circle_members').where('uid', '==', uid).get(),
  ]);
  const circles = new Set(memberships.docs.map((d) => d.data().circleId as string));
  const ids = newlyUnlocked(
    {
      // Only count circles this person actually belongs to.
      completions: completions.map((c) => ({ ...c, circleIds: c.circleIds.filter((id) => circles.has(id)) })),
      rest: state.data()?.rest ?? emptyRest(),
      joinedWeekly: state.data()?.joinedWeekly ?? [],
      customCount: state.data()?.custom?.length ?? 0,
      today: toDateKey(new Date(Date.now() + 86_400_000)),
    },
    Object.fromEntries(earned.docs.map((d) => [d.data().achievementId, d.data().unlockedAt])),
  );
  await Promise.all(
    ids.map((achievementId) =>
      db.doc(`user_achievements/${uid}_${achievementId}`).set({ uid, achievementId, unlockedAt: Date.now() }),
    ),
  );
}

export const onCompletionCreated = onDocumentCreated('completions/{id}', async (event) => {
  const completion = event.data?.data() as (Completion & { uid: string }) | undefined;
  if (!completion) return;
  const [completions, memberships] = await Promise.all([
    completionsOf(completion.uid),
    db.collection('circle_members').where('uid', '==', completion.uid).get(),
  ]);
  await Promise.all(memberships.docs.map((d) => recount(d.data().circleId, completion.uid, completions)));
  await award(completion.uid);
});

export const onUserStateWritten = onDocumentWritten('users/{uid}/private/state', (event) => award(event.params.uid));

export const onCircleUpdated = onDocumentUpdated('circles/{circleId}', async (event) => {
  const before = event.data?.before.data().weekly;
  const after = event.data?.after.data().weekly;
  if (!after || (before?.weeklyId === after.weeklyId && before?.weekKey === after.weekKey)) return;
  if (after.weekKey !== weekKey(after.weekKey)) return;
  const members = await db.collection('circle_members').where('circleId', '==', event.params.circleId).get();
  await Promise.all(members.docs.map(async (m) => recount(event.params.circleId, m.data().uid, await completionsOf(m.data().uid))));
});

/** If the creator leaves, hand the Circle on; if nobody is left, remove it. */
export const onMemberLeft = onDocumentDeleted('circle_members/{id}', async (event) => {
  const left = event.data?.data();
  if (!left) return;
  const circle = db.doc(`circles/${left.circleId}`);
  const data = (await circle.get()).data();
  if (!data || data.ownerId !== left.uid) return;
  const next = (await db.collection('circle_members').where('circleId', '==', left.circleId).limit(1).get()).docs[0];
  if (next) await circle.update({ ownerId: next.data().uid });
  else {
    await db.doc(`invites/${data.code}`).delete();
    await db.recursiveDelete(circle);
  }
});

export const onChallengeSubmitted = onDocumentCreated('challenges/{id}', async (event) => {
  const data = event.data?.data();
  // Automatic rejection only. Approval always needs a human moderator.
  if (data && isUnsafeText(`${data.title} ${data.description}`)) await event.data!.ref.update({ status: 'rejected' });
});

export const deleteAccount = onCall(async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in first.');

  const owned = await db.collection('circles').where('ownerId', '==', uid).get();
  for (const circle of owned.docs) {
    const members = await db.collection('circle_members').where('circleId', '==', circle.id).get();
    await Promise.all(members.docs.map((m) => m.ref.delete()));
    await db.doc(`invites/${circle.data().code}`).delete();
    await db.recursiveDelete(circle.ref);
  }
  for (const [name, field] of [['completions', 'uid'], ['circle_members', 'uid'], ['user_achievements', 'uid'], ['blocked_users', 'ownerId'], ['challenges', 'authorId']]) {
    const snap = await db.collection(name).where(field, '==', uid).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
  await db.doc(`public_profiles/${uid}`).delete();
  await db.recursiveDelete(db.doc(`users/${uid}`));
  await getAuth().deleteUser(uid);
  return { ok: true };
});
