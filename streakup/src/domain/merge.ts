import type { SyncedState } from '@/services/types';

/** Matches the window in firestore.rules (14 days), with a day to spare. */
export const MAX_BACKFILL_MS = 13 * 86_400_000;

const unique = <T>(items: T[], key: (item: T) => string) => [...new Map(items.map((i) => [key(i), i])).values()];

/**
 * A device that has never synced combines both sides so nothing is lost.
 * After that the newer side wins, so deletions aren't resurrected.
 */
export const mergeState = (local: SyncedState, remote: SyncedState | null, syncedBefore: boolean): SyncedState => {
  if (!remote) return local;
  if (syncedBefore) return remote.updatedAt > local.updatedAt ? remote : local;
  return {
    rest: {
      history: unique([...remote.rest.history, ...local.rest.history], (h) => h.from),
      dates: [...new Set([...remote.rest.dates, ...local.rest.dates])],
      breaks: unique([...(remote.rest.breaks ?? []), ...(local.rest.breaks ?? [])], (b) => b.from),
    },
    active: unique([...(remote.active ?? []), ...local.active], (a) => a.challengeId),
    drops: unique([...(remote.drops ?? []), ...local.drops], (d) => d.dateKey).sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
    dismissed: [...new Set([...(remote.dismissed ?? []), ...local.dismissed])],
    feedback: { ...(remote.feedback ?? {}), ...local.feedback },
    saved: [...new Set([...remote.saved, ...local.saved])],
    custom: unique([...remote.custom, ...local.custom], (c) => c.id),
    joinedWeekly: unique([...remote.joinedWeekly, ...local.joinedWeekly], (j) => `${j.weeklyId}_${j.weekKey}`),
    showcase: remote.showcase.length ? remote.showcase : local.showcase,
    interests: remote.interests.length ? remote.interests : local.interests,
    timePref: remote.timePref,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
  };
};
