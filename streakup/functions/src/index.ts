// Server authority for anything a user must not be able to write directly.
// Domain rules are imported from the app and bundled, so both sides agree.
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { onDocumentCreated, onDocumentDeleted, onDocumentUpdated, onDocumentWritten } from 'firebase-functions/v2/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { newlyUnlocked } from '../../src/domain/achievements';
import { dayNumber, toDateKey, weekKey } from '../../src/domain/dates';
import { acceptRest, serverRecord } from '../../src/domain/server';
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

/**
 * The authoritative points ledger and streak figures. Clients can read them but never
 * write them. Reward ids are deterministic, so running this twice changes nothing.
 */
async function settle(uid: string) {
  await award(uid);
  await db.runTransaction(async (tx) => {
    const statsRef = db.doc(`user_stats/${uid}`);
    const [done, state, earned, stats, memberships, profile] = await Promise.all([
      tx.get(db.collection('completions').where('uid', '==', uid)),
      tx.get(db.doc(`users/${uid}/private/state`)),
      tx.get(db.collection('user_achievements').where('uid', '==', uid)),
      tx.get(statsRef),
      tx.get(db.collection('circle_members').where('uid', '==', uid)),
      tx.get(db.doc(`public_profiles/${uid}`)),
    ]);
    const circles = new Set(memberships.docs.map((d) => d.data().circleId as string));
    // "Today" runs a day ahead of UTC so no time zone is treated as missed early.
    const today = toDateKey(new Date(Date.now() + 86_400_000));
    const rest = acceptRest(stats.data()?.rest ?? null, state.data()?.rest, toDateKey());
    const record = serverRecord({
      completions: done.docs
        .map((d) => d.data() as Completion)
        .filter(plausible)
        .map((c) => ({ ...c, circleIds: c.circleIds.filter((id) => circles.has(id)) })),
      joinedWeekly: state.data()?.joinedWeekly ?? [],
      unlocked: Object.fromEntries(earned.docs.map((d) => [d.data().achievementId, d.data().unlockedAt])),
      rest,
      today,
    });
    tx.set(statsRef, { uid, ...record.stats, rest, updatedAt: Date.now() });
    for (const r of record.ledger) tx.set(db.doc(`user_rewards/${uid}_${r.id}`), { uid, ...r });
    if (profile.exists) tx.update(profile.ref, profileFigures(profile.data()!, record.stats.current, earned.docs.map((d) => d.data().achievementId)));
  });
}

const profileFigures = (profile: FirebaseFirestore.DocumentData, streak: number, earned: string[]) => ({
  streak: profile.showStreak ? streak : FieldValue.delete(),
  ...(profile.achievements ? { achievements: (profile.achievements as string[]).filter((a) => earned.includes(a)) } : {}),
});

/** The app can ask to show a streak; only the server can say what it is. */
export const onProfileWritten = onDocumentWritten('public_profiles/{uid}', async (event) => {
  const data = event.data?.after.data();
  if (!data) return;
  const uid = event.params.uid;
  const [stats, earned] = await Promise.all([
    db.doc(`user_stats/${uid}`).get(),
    db.collection('user_achievements').where('uid', '==', uid).get(),
  ]);
  const owned = earned.docs.map((d) => d.data().achievementId as string);
  const streak = stats.data()?.current ?? 0;
  const badges = (data.achievements as string[] | undefined)?.filter((a) => owned.includes(a));
  // Only write on a difference, otherwise this would trigger itself forever.
  if (data.streak === (data.showStreak ? streak : undefined) && badges?.length === data.achievements?.length) return;
  await event.data!.after.ref.update(profileFigures(data, streak, owned));
});

export const onCompletionCreated = onDocumentCreated('completions/{id}', async (event) => {
  const completion = event.data?.data() as (Completion & { uid: string }) | undefined;
  if (!completion) return;
  const [completions, memberships] = await Promise.all([
    completionsOf(completion.uid),
    db.collection('circle_members').where('uid', '==', completion.uid).get(),
  ]);
  await Promise.all(memberships.docs.map((d) => recount(d.data().circleId, completion.uid, completions)));
  await settle(completion.uid);
});

export const onUserStateWritten = onDocumentWritten('users/{uid}/private/state', (event) => settle(event.params.uid));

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
  for (const [name, field] of [['completions', 'uid'], ['user_rewards', 'uid'], ['circle_members', 'uid'], ['user_achievements', 'uid'], ['blocked_users', 'ownerId'], ['challenges', 'authorId']]) {
    const snap = await db.collection(name).where(field, '==', uid).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
  await db.doc(`public_profiles/${uid}`).delete();
  await db.doc(`user_stats/${uid}`).delete();
  await db.recursiveDelete(db.doc(`users/${uid}`));
  await getAuth().deleteUser(uid);
  return { ok: true };
});
