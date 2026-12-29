import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { LIBRARY } from '@/data/challenges';
import { ACHIEVEMENTS, newlyUnlocked, type AchievementId } from '@/domain/achievements';
import { toDateKey, weekKey } from '@/domain/dates';
import { defaultNotificationPrefs, planNotifications, type NotificationPrefs } from '@/domain/reminders';
import { emptyRest, setRestWeekdays, streakStats, toggleRestDate } from '@/domain/streaks';
import type { AgeBand, CategoryId, Challenge, Circle, Completion, Level, ReactionKind, RestSchedule, TimePref, WeeklyJoin } from '@/domain/types';
import { MAX_BACKFILL_MS, mergeState } from '@/domain/merge';
import { weeklyById } from '@/domain/weekly';
import { backend } from '@/services';
import { sampleMembers } from '@/services/demo';
import { notifyNow, schedule } from '@/services/notifications';
import type { Account, Me, SyncedState } from '@/services/types';

export interface Profile {
  localId: string;
  displayName: string;
  username: string;
  bio: string;
  avatarColor: number;
  interests: CategoryId[];
  timePref: TimePref;
  ageBand: AgeBand | null;
  onboarded: boolean;
  showcase: AchievementId[];
}

export interface Privacy {
  publicProfile: boolean;
  showStreak: boolean;
  showAchievements: boolean;
  showBio: boolean;
}

export interface InboxItem {
  id: string;
  title: string;
  body: string;
  at: number;
  read: boolean;
}

interface Data {
  profile: Profile;
  privacy: Privacy;
  notifications: NotificationPrefs;
  completions: Completion[];
  active: { challengeId: string; level: Level; startedAt: number }[];
  saved: string[];
  custom: Challenge[];
  joinedWeekly: WeeklyJoin[];
  unlocked: Partial<Record<AchievementId, number>>;
  rest: RestSchedule;
  dropOverride: { dateKey: string; challengeId: string } | null;
  circles: Circle[];
  blocked: { uid: string; name: string }[];
  inbox: InboxItem[];
  /** Account the local data belongs to, once signed in. */
  ownerUid: string | null;
  /** When synced settings last changed here, and when they were last reconciled. */
  stateUpdatedAt: number;
  syncedAt: number;
}

interface Session {
  hydrated: boolean;
  account: Account | null;
  syncState: 'idle' | 'syncing' | 'error';
  celebration: { completion: Completion; unlocked: AchievementId[] } | null;
}

interface Actions {
  finishOnboarding(input: { interests: CategoryId[]; timePref: TimePref; times: string[]; ageBand: AgeBand; dropId: string | null }): void;
  updateProfile(patch: Partial<Profile>): void;
  updatePrivacy(patch: Partial<Privacy>): void;
  updateNotifications(patch: Partial<NotificationPrefs>): void;
  begin(challengeId: string, level: Level): void;
  abandon(challengeId: string): void;
  complete(challengeId: string, level: Level): boolean;
  dismissCelebration(): void;
  toggleSaved(challengeId: string): void;
  setDrop(challengeId: string): void;
  addCustom(input: Omit<Challenge, 'id' | 'custom' | 'levels'>): string;
  removeCustom(id: string): void;
  joinWeekly(weeklyId: string): void;
  setRestDays(weekdays: number[]): void;
  toggleRestToday(): boolean;
  createCircle(input: { name: string; appearance: number }): Promise<Circle>;
  joinCircle(code: string): Promise<Circle>;
  refreshCircles(): Promise<void>;
  startCircleWeekly(circleId: string, weeklyId: string): Promise<void>;
  react(circleId: string, to: string, kind: ReactionKind): Promise<void>;
  leaveCircle(circleId: string): Promise<void>;
  addSampleMembers(circleId: string): void;
  report(circleId: string, targetUid: string, reason: string): Promise<void>;
  setBlocked(uid: string, name: string, blocked: boolean): Promise<void>;
  markInboxRead(): void;
  sync(): Promise<void>;
  attachAccount(account: Account | null): void;
  reset(): void;
}

export type State = Data & Session & Actions;

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const freshData = (): Data => {
  const localId = `local-${newId()}`;
  return {
    profile: {
      localId,
      displayName: 'You',
      username: `member_${localId.slice(-5)}`,
      bio: '',
      avatarColor: 0,
      interests: [],
      timePref: 'flexible',
      ageBand: null,
      onboarded: false,
      showcase: [],
    },
    // Private by default.
    privacy: { publicProfile: false, showStreak: false, showAchievements: false, showBio: false },
    notifications: defaultNotificationPrefs(),
    completions: [],
    active: [],
    saved: [],
    custom: [],
    joinedWeekly: [],
    unlocked: {},
    rest: emptyRest(),
    dropOverride: null,
    circles: [],
    blocked: [],
    inbox: [],
    ownerUid: null,
    stateUpdatedAt: 0,
    syncedAt: 0,
  };
};

export const selectMe = (s: State): Me => ({
  uid: s.account?.uid ?? s.profile.localId,
  name: s.profile.displayName,
  color: s.profile.avatarColor,
  ageBand: s.profile.ageBand ?? 'under13',
});

export const findChallenge = (custom: Challenge[], id: string): Challenge | undefined =>
  LIBRARY.find((c) => c.id === id) ?? custom.find((c) => c.id === id);

const syncedState = (s: Data): SyncedState => ({
  rest: s.rest,
  saved: s.saved,
  custom: s.custom,
  joinedWeekly: s.joinedWeekly,
  showcase: s.profile.showcase,
  interests: s.profile.interests,
  timePref: s.profile.timePref,
  updatedAt: s.stateUpdatedAt,
});

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const api = () => backend(() => get().circles).circles;

      const putCircle = (circle: Circle) =>
        set((s) => ({
          circles: s.circles.some((c) => c.id === circle.id)
            ? s.circles.map((c) => (c.id === circle.id ? circle : c))
            : [...s.circles, circle],
        }));

      const circle = (id: string) => {
        const found = get().circles.find((c) => c.id === id);
        if (!found) throw new Error('That Circle is no longer available.');
        return found;
      };

      const requireSocial = () => {
        const s = get();
        if (s.profile.ageBand === 'under13') throw new Error('Circles are available from age 13.');
        if (backend(() => get().circles).mode === 'firebase' && !s.account)
          throw new Error('Sign in under Profile, Account to use Circles.');
      };

      const reschedule = () => {
        const s = get();
        void schedule(planNotifications(s.notifications, s.circles.length > 0)).catch(() => {});
      };

      /** Record anything newly earned; returns the ids. */
      const award = (): AchievementId[] => {
        const s = get();
        const ids = newlyUnlocked(
          { completions: s.completions, rest: s.rest, joinedWeekly: s.joinedWeekly, customCount: s.custom.length, today: toDateKey() },
          s.unlocked,
        );
        if (!ids.length) return ids;
        const at = Date.now();
        const names = ids.map((id) => ACHIEVEMENTS.find((a) => a.id === id)!.name);
        set({
          unlocked: { ...s.unlocked, ...Object.fromEntries(ids.map((id) => [id, at])) },
          inbox: [
            ...names.map((name, i) => ({ id: `ach-${ids[i]}`, title: 'Achievement unlocked', body: name, at, read: false })),
            ...s.inbox,
          ].slice(0, 30),
        });
        if (s.notifications.achievements) void notifyNow('Achievement unlocked', names.join(', ')).catch(() => {});
        return ids;
      };

      let syncAgain = false;

      /** Mark synced settings as changed and push them when an account is connected. */
      const touched = () => {
        set({ stateUpdatedAt: Date.now() });
        void get().sync();
      };

      return {
        ...freshData(),
        hydrated: false,
        account: null,
        syncState: 'idle',
        celebration: null,

        finishOnboarding: ({ interests, timePref, times, ageBand, dropId }) => {
          set((s) => ({
            profile: { ...s.profile, interests, timePref, ageBand: s.profile.ageBand ?? ageBand, onboarded: true },
            notifications: times.length ? { ...s.notifications, times } : s.notifications,
            dropOverride: dropId ? { dateKey: toDateKey(), challengeId: dropId } : null,
          }));
          reschedule();
        },
        updateProfile: (patch) => {
          set((s) => ({ profile: { ...s.profile, ...patch } }));
          void get().sync();
        },
        updatePrivacy: (patch) => {
          set((s) => ({ privacy: { ...s.privacy, ...patch } }));
          void get().sync();
        },
        updateNotifications: (patch) => {
          set((s) => ({ notifications: { ...s.notifications, ...patch } }));
          reschedule();
        },

        begin: (challengeId, level) =>
          set((s) => ({
            active: [{ challengeId, level, startedAt: Date.now() }, ...s.active.filter((a) => a.challengeId !== challengeId)],
          })),
        abandon: (challengeId) => set((s) => ({ active: s.active.filter((a) => a.challengeId !== challengeId) })),

        complete: (challengeId, level) => {
          const s = get();
          const challenge = findChallenge(s.custom, challengeId);
          const dateKey = toDateKey();
          const id = `${challengeId}_${dateKey}`;
          // One per challenge per day, which also absorbs double taps.
          if (!challenge || s.completions.some((c) => c.id === id)) return false;
          const week = weekKey(dateKey);
          const counted = s.circles.filter((c) => {
            if (c.weekly?.weekKey !== week) return false;
            const w = weeklyById(c.weekly.weeklyId);
            return !!w && (!w.category || w.category === challenge.category);
          });
          const completion: Completion = {
            id, challengeId, level, dateKey,
            title: challenge.title,
            category: challenge.category,
            minutes: challenge.levels[level].minutes,
            at: Date.now(),
            circleIds: counted.map((c) => c.id),
          };
          const me = selectMe(s).uid;
          set({
            completions: [...s.completions, completion],
            active: s.active.filter((a) => a.challengeId !== challengeId),
            // Optimistic; with Firebase the Cloud Function is authoritative.
            circles: s.circles.map((c) =>
              completion.circleIds.includes(c.id)
                ? {
                    ...c,
                    members: c.members.map((m) =>
                      m.uid === me ? { ...m, weekKey: week, weekCount: (m.weekKey === week ? m.weekCount : 0) + 1 } : m,
                    ),
                  }
                : c,
            ),
          });
          set({ celebration: { completion, unlocked: award() } });
          void get().sync();
          return true;
        },
        dismissCelebration: () => set({ celebration: null }),

        toggleSaved: (id) => {
          set((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] }));
          touched();
        },
        setDrop: (challengeId) => set({ dropOverride: { dateKey: toDateKey(), challengeId } }),

        addCustom: (input) => {
          const id = `custom-${newId()}`;
          const m = input.minutes;
          const levels = {
            quick: { mission: `A short version: ${input.description}`, minutes: Math.max(1, Math.round(m / 2)) },
            standard: { mission: input.description, minutes: m },
            stretch: { mission: `Go a bit further: ${input.description}`, minutes: Math.min(180, Math.round(m * 1.5)) },
          };
          set((s) => ({ custom: [{ ...input, id, custom: true, levels }, ...s.custom] }));
          award();
          touched();
          return id;
        },
        removeCustom: (id) => {
          set((s) => ({
            custom: s.custom.filter((c) => c.id !== id),
            active: s.active.filter((a) => a.challengeId !== id),
            saved: s.saved.filter((x) => x !== id),
          }));
          touched();
        },

        joinWeekly: (weeklyId) => {
          const week = weekKey(toDateKey());
          set((s) =>
            s.joinedWeekly.some((j) => j.weeklyId === weeklyId && j.weekKey === week)
              ? s
              : { joinedWeekly: [...s.joinedWeekly, { weeklyId, weekKey: week }] },
          );
          award();
          touched();
        },

        setRestDays: (weekdays) => {
          set((s) => ({ rest: setRestWeekdays(s.rest, weekdays, toDateKey()) }));
          touched();
        },
        toggleRestToday: () => {
          const today = toDateKey();
          const before = get().rest;
          const after = toggleRestDate(before, today, today);
          set({ rest: after });
          if (after !== before) touched();
          return after !== before;
        },

        createCircle: async (input) => {
          requireSocial();
          const created = await api().create(selectMe(get()), input);
          putCircle(created);
          reschedule();
          return created;
        },
        joinCircle: async (code) => {
          requireSocial();
          const joined = await api().join(selectMe(get()), code);
          putCircle(joined);
          reschedule();
          return joined;
        },
        refreshCircles: async () => {
          const s = get();
          if (s.profile.ageBand === 'under13' || (backend(() => s.circles).mode === 'firebase' && !s.account)) return;
          set({ circles: await api().list(selectMe(s)) });
        },
        startCircleWeekly: async (id, weeklyId) => {
          const current = circle(id);
          const next = await api().startWeekly(selectMe(get()), current, weeklyId);
          const week = next.weekly!.weekKey;
          // Teammate counts restart with a new challenge; samples keep theirs for preview.
          putCircle({ ...next, members: next.members.map((m) => (m.sample ? m : { ...m, weekKey: week, weekCount: 0 })) });
        },
        react: async (id, to, kind) => {
          putCircle(await api().react(selectMe(get()), circle(id), to, kind));
        },
        leaveCircle: async (id) => {
          await api().leave(selectMe(get()), circle(id));
          set((s) => ({ circles: s.circles.filter((c) => c.id !== id) }));
          reschedule();
        },
        addSampleMembers: (id) => {
          const c = circle(id);
          if (c.members.some((m) => m.sample)) return;
          putCircle({ ...c, members: [...c.members, ...sampleMembers()] });
        },
        report: (circleId, targetUid, reason) => api().report(selectMe(get()), { circleId, targetUid, reason }),
        setBlocked: async (uid, name, blocked) => {
          await api().setBlocked(selectMe(get()), { uid, name }, blocked);
          set((s) => ({
            blocked: blocked
              ? [...s.blocked.filter((b) => b.uid !== uid), { uid, name }]
              : s.blocked.filter((b) => b.uid !== uid),
          }));
        },

        markInboxRead: () => set((s) => ({ inbox: s.inbox.map((i) => ({ ...i, read: true })) })),

        sync: async () => {
          const { sync } = backend(() => get().circles);
          const s = get();
          if (!sync || !s.account || !s.profile.ageBand || s.profile.ageBand === 'under13') return;
          if (s.syncState === 'syncing') {
            syncAgain = true;
            return;
          }
          const uid = s.account.uid;
          set({ syncState: 'syncing' });
          try {
            const { displayName, username, bio, ageBand } = get().profile;
            await sync.saveUser(uid, { ageBand: ageBand!, displayName, username, bio });

            const remoteState = await sync.pullState(uid);
            const now = get();
            const local = syncedState(now);
            const merged = mergeState(local, remoteState, now.syncedAt > 0);
            set((state) => ({
              rest: merged.rest,
              saved: merged.saved,
              custom: merged.custom,
              joinedWeekly: merged.joinedWeekly,
              stateUpdatedAt: merged.updatedAt,
              profile: { ...state.profile, showcase: merged.showcase as AchievementId[], interests: merged.interests, timePref: merged.timePref },
            }));
            await sync.pushState(uid, merged);

            const remote = await sync.pullCompletions(uid);
            const known = new Set(remote.map((c) => c.id));
            // Server rules refuse old backfills; those stay on this device only.
            const oldest = Date.now() - MAX_BACKFILL_MS;
            const results = await Promise.allSettled(
              get().completions.filter((c) => !known.has(c.id) && c.at > oldest).map((c) => sync.pushCompletion(uid, c)),
            );
            const localIds = new Set(get().completions.map((c) => c.id));
            set((state) => ({ completions: [...state.completions, ...remote.filter((c) => !localIds.has(c.id))].sort((a, b) => a.at - b.at) }));

            const [unlocked, blocked] = await Promise.all([sync.pullUnlocked(uid), sync.pullBlocked(uid)]);
            set((state) => ({ unlocked: { ...unlocked, ...state.unlocked }, blocked }));

            const privacy = get().privacy;
            const stats = streakStats(get().completions, get().rest, toDateKey());
            await sync.publishProfile(
              uid,
              privacy.publicProfile
                ? {
                    displayName,
                    username,
                    ...(privacy.showBio ? { bio } : {}),
                    ...(privacy.showStreak ? { streak: stats.current } : {}),
                    ...(privacy.showAchievements ? { achievements: merged.showcase } : {}),
                  }
                : null,
            );
            award();
            const failed = results.some((r) => r.status === 'rejected');
            set({ syncState: failed ? 'error' : 'idle', syncedAt: Date.now() });
          } catch {
            // Offline or refused: data is safe locally and the next sync retries.
            set({ syncState: 'error' });
          }
          if (syncAgain) {
            syncAgain = false;
            await get().sync();
          }
        },

        attachAccount: (account) => {
          const { ownerUid } = get();
          // Never show one account's history to another.
          if (account && ownerUid && ownerUid !== account.uid) get().reset();
          set({ account, ...(account ? { ownerUid: account.uid } : {}) });
          if (account) void get().sync().then(() => get().refreshCircles().catch(() => {}));
        },

        reset: () => {
          const { profile } = get();
          const data = freshData();
          // The age answer survives a reset so the age check can't simply be retried.
          set({ ...data, profile: { ...data.profile, ageBand: profile.ageBand }, celebration: null, syncState: 'idle' });
          reschedule();
        },
      };
    },
    {
      name: 'streakup-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated, account, syncState, celebration, ...rest }) =>
        Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as unknown as State,
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);
