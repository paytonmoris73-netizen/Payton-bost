import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { LIBRARY, libraryChallenge } from '@/data/challenges';
import { ACHIEVEMENTS, newlyUnlocked, type AchievementId } from '@/domain/achievements';
import { toDateKey, weekKey } from '@/domain/dates';
import { availability, buildDrop, type Taste } from '@/domain/engine';
import { levelFor } from '@/domain/levels';
import { rewardLedger, totalPoints } from '@/domain/rewards';
import { defaultNotificationPrefs, planNotifications, type NotificationPrefs } from '@/domain/reminders';
import { emptyRest, endBreak, planBreak, setRestWeekdays, streakStats, toggleRestDate } from '@/domain/streaks';
import type { ActiveChallenge, AgeBand, CategoryId, Challenge, Circle, Completion, DailyDrop, Level, ReactionKind, RestSchedule, TimePref, WeeklyJoin } from '@/domain/types';
import { MAX_BACKFILL_MS, mergeState } from '@/domain/merge';
import { completedWeeklyJoins, weeklyById } from '@/domain/weekly';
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
  active: ActiveChallenge[];
  saved: string[];
  custom: Challenge[];
  joinedWeekly: WeeklyJoin[];
  unlocked: Partial<Record<AchievementId, number>>;
  rest: RestSchedule;
  drops: DailyDrop[];
  dismissed: string[];
  feedback: Record<string, 1 | -1>;
  seenAchievements: string[];
  circles: Circle[];
  blocked: { uid: string; name: string }[];
  inbox: InboxItem[];
  /** Account the local data belongs to, once signed in. */
  ownerUid: string | null;
  /** When synced settings last changed here, and when they were last reconciled. */
  stateUpdatedAt: number;
  syncedAt: number;
}

export interface Celebration {
  completion: Completion;
  unlocked: AchievementId[];
  points: number;
  streak: number;
  /** Set when this completion reached a new level. */
  level: string | null;
  weekly: string[];
}

export type Result = { ok: true } | { ok: false; reason: string };

interface Session {
  hydrated: boolean;
  account: Account | null;
  syncState: 'idle' | 'syncing' | 'error';
  celebration: Celebration | null;
}

interface Actions {
  finishOnboarding(input: { interests: CategoryId[]; timePref: TimePref; times: string[]; ageBand: AgeBand; dropId: string | null }): void;
  updateProfile(patch: Partial<Profile>): void;
  updatePrivacy(patch: Partial<Privacy>): void;
  updateNotifications(patch: Partial<NotificationPrefs>): void;
  ensureDrop(): void;
  selectDrop(tier: Level): void;
  chooseDrop(challengeId: string): void;
  begin(challengeId: string): Result;
  pause(challengeId: string): void;
  resume(challengeId: string): void;
  abandon(challengeId: string): void;
  complete(challengeId: string): Result;
  dismissCelebration(): void;
  toggleSaved(challengeId: string): void;
  sendFeedback(challengeId: string, vote: 1 | -1): void;
  dismissRecommendation(challengeId: string): void;
  restoreRecommendations(): void;
  addCustom(input: CustomInput): string;
  updateCustom(id: string, input: CustomInput): void;
  setArchived(id: string, archived: boolean): void;
  removeCustom(id: string): void;
  joinWeekly(weeklyId: string): void;
  planBreak(from: string, days: number): boolean;
  endBreak(): void;
  toggleRestDate(dateKey: string): boolean;
  markAchievementsSeen(): void;
  setRestDays(weekdays: number[]): void;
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

export type CustomInput = Pick<Challenge, 'title' | 'description' | 'category' | 'difficulty' | 'minutes' | 'frequency' | 'reminderTime'>;

const customFields = (input: CustomInput) => ({
  instructions: input.description,
  tier: (input.minutes <= 5 ? 'quick' : input.minutes <= 15 ? 'standard' : 'stretch') as Level,
  custom: true,
  visibility: 'private' as const,
});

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
    drops: [],
    dismissed: [],
    feedback: {},
    seenAchievements: [],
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
  libraryChallenge(id) ?? custom.find((c) => c.id === id);

export const tasteOf = (s: Pick<State, 'profile' | 'completions' | 'feedback' | 'dismissed'>, today: string): Taste => ({
  interests: s.profile.interests,
  timePref: s.profile.timePref,
  completions: s.completions,
  feedback: s.feedback,
  dismissed: s.dismissed,
  today,
});

/** Today's offer: the stored one, or what will be stored. */
export const dropFor = (s: Parameters<typeof tasteOf>[0] & { drops: DailyDrop[] }, today: string): DailyDrop =>
  s.drops.find((d) => d.dateKey === today) ?? buildDrop(LIBRARY, tasteOf(s, today), s.drops);

export const ledgerOf = (s: Pick<State, 'completions' | 'joinedWeekly' | 'unlocked'>) => rewardLedger(s);

/** Upgrade data saved by the first version of the app. */
export const migrate = (persisted: unknown, version: number) => {
  const old = persisted as Record<string, any>;
  if (version >= 2) return old as unknown as State;
  const today = toDateKey();
  return {
    ...old,
    notifications: { ...defaultNotificationPrefs(), ...old.notifications },
    active: (old.active ?? []).map((a: any) => ({ challengeId: a.challengeId, startedAt: a.startedAt, startedOn: toDateKey(new Date(a.startedAt)) })),
    custom: (old.custom ?? []).map(({ levels, ...c }: any) => ({
      ...c,
      instructions: levels?.standard?.mission ?? c.description,
      tier: c.minutes <= 5 ? 'quick' : c.minutes <= 15 ? 'standard' : 'stretch',
      createdOn: today,
    })),
    drops: [],
    dismissed: [],
    feedback: {},
    seenAchievements: Object.keys(old.unlocked ?? {}),
    dropOverride: undefined,
  } as unknown as State;
};

const syncedState = (s: Data): SyncedState => ({
  rest: s.rest,
  saved: s.saved,
  custom: s.custom,
  joinedWeekly: s.joinedWeekly,
  showcase: s.profile.showcase,
  interests: s.profile.interests,
  timePref: s.profile.timePref,
  active: s.active,
  drops: s.drops,
  dismissed: s.dismissed,
  feedback: s.feedback,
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
        const week = weekKey(toDateKey());
        const plan = planNotifications(s.notifications, {
          hasCircles: s.circles.length > 0,
          joinedWeekly: s.joinedWeekly.some((j) => j.weekKey === week),
          custom: s.custom,
          today: toDateKey(),
        });
        void schedule(plan).catch(() => {});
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
          }));
          if (dropId) get().chooseDrop(dropId);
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

        ensureDrop: () => {
          const today = toDateKey();
          const s = get();
          if (s.drops.some((d) => d.dateKey === today)) return;
          set({ drops: [...s.drops, dropFor(s, today)].slice(-60) });
          touched();
        },
        selectDrop: (tier) => {
          get().ensureDrop();
          const today = toDateKey();
          set((s) => ({ drops: s.drops.map((d) => (d.dateKey === today ? { ...d, selectedId: d.ids[tier] } : d)) }));
          touched();
        },
        chooseDrop: (challengeId) => {
          const challenge = findChallenge(get().custom, challengeId);
          if (!challenge) return;
          get().ensureDrop();
          const today = toDateKey();
          set((s) => ({
            drops: s.drops.map((d) =>
              d.dateKey === today ? { ...d, ids: { ...d.ids, [challenge.tier]: challengeId }, selectedId: challengeId } : d,
            ),
          }));
          touched();
        },

        begin: (challengeId) => {
          const s = get();
          const challenge = findChallenge(s.custom, challengeId);
          const today = toDateKey();
          if (!challenge) return { ok: false, reason: 'That challenge is no longer available.' };
          const open = availability(challenge, s.completions, today);
          if (!open.ok) return open;
          if (s.active.some((a) => a.challengeId === challengeId)) get().resume(challengeId);
          else {
            set({ active: [{ challengeId, startedAt: Date.now(), startedOn: today }, ...s.active] });
            touched();
          }
          return { ok: true };
        },
        pause: (challengeId) => {
          set((s) => ({ active: s.active.map((a) => (a.challengeId === challengeId ? { ...a, pausedOn: toDateKey() } : a)) }));
          touched();
        },
        resume: (challengeId) => {
          set((s) => ({
            active: s.active.map((a) => (a.challengeId === challengeId && a.pausedOn ? { ...a, pausedOn: null, startedAt: Date.now() } : a)),
          }));
          touched();
        },
        abandon: (challengeId) => {
          set((s) => ({ active: s.active.filter((a) => a.challengeId !== challengeId) }));
          touched();
        },

        complete: (challengeId) => {
          const s = get();
          const challenge = findChallenge(s.custom, challengeId);
          const dateKey = toDateKey();
          if (!challenge) return { ok: false, reason: 'That challenge is no longer available.' };
          // Checked first so a double tap reports "done", not "not started".
          const open = availability(challenge, s.completions, dateKey);
          if (!open.ok) return open;
          const entry = s.active.find((a) => a.challengeId === challengeId);
          if (!entry || entry.pausedOn) return { ok: false, reason: 'Start the challenge first.' };
          const week = weekKey(dateKey);
          const counted = s.circles.filter((c) => {
            if (c.weekly?.weekKey !== week) return false;
            const w = weeklyById(c.weekly.weeklyId);
            return !!w && (!w.category || w.category === challenge.category);
          });
          const completion: Completion = {
            id: `${challengeId}_${dateKey}`,
            challengeId,
            dateKey,
            level: challenge.tier,
            title: challenge.title,
            category: challenge.category,
            minutes: challenge.minutes,
            at: Date.now(),
            circleIds: counted.map((c) => c.id),
          };
          const me = selectMe(s).uid;
          const before = totalPoints(ledgerOf(s));
          const weekliesBefore = new Set(completedWeeklyJoins(s.joinedWeekly, s.completions).map((j) => `${j.weeklyId}_${j.weekKey}`));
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
          const unlocked = award();
          const after = get();
          const points = totalPoints(ledgerOf(after));
          const level = levelFor(points).current;
          set({
            celebration: {
              completion,
              unlocked,
              points: points - before,
              streak: streakStats(after.completions, after.rest, dateKey).current,
              level: level.level > levelFor(before).current.level ? level.name : null,
              weekly: completedWeeklyJoins(after.joinedWeekly, after.completions)
                .filter((j) => !weekliesBefore.has(`${j.weeklyId}_${j.weekKey}`))
                .map((j) => weeklyById(j.weeklyId)!.title),
            },
          });
          touched();
          return { ok: true };
        },
        dismissCelebration: () => set({ celebration: null }),

        toggleSaved: (id) => {
          set((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] }));
          touched();
        },
        sendFeedback: (id, vote) => {
          set((s) => ({ feedback: { ...s.feedback, [id]: vote } }));
          touched();
        },
        dismissRecommendation: (id) => {
          set((s) => ({ dismissed: [...new Set([...s.dismissed, id])] }));
          touched();
        },
        restoreRecommendations: () => {
          set({ dismissed: [] });
          touched();
        },

        addCustom: (input) => {
          const id = `custom-${newId()}`;
          set((s) => ({ custom: [{ ...input, ...customFields(input), id, createdOn: toDateKey() }, ...s.custom] }));
          award();
          touched();
          reschedule();
          return id;
        },
        updateCustom: (id, input) => {
          set((s) => ({ custom: s.custom.map((c) => (c.id === id ? { ...c, ...input, ...customFields(input) } : c)) }));
          touched();
          reschedule();
        },
        setArchived: (id, archived) => {
          set((s) => ({
            custom: s.custom.map((c) => (c.id === id ? { ...c, archived } : c)),
            active: archived ? s.active.filter((a) => a.challengeId !== id) : s.active,
          }));
          touched();
          reschedule();
        },
        removeCustom: (id) => {
          set((s) => ({
            custom: s.custom.filter((c) => c.id !== id),
            active: s.active.filter((a) => a.challengeId !== id),
            saved: s.saved.filter((x) => x !== id),
          }));
          touched();
          reschedule();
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
          reschedule();
        },

        setRestDays: (weekdays) => {
          set((s) => ({ rest: setRestWeekdays(s.rest, weekdays, toDateKey()) }));
          touched();
        },
        toggleRestDate: (dateKey) => {
          const before = get().rest;
          const after = toggleRestDate(before, dateKey, toDateKey());
          set({ rest: after });
          if (after !== before) touched();
          return after !== before;
        },
        planBreak: (from, days) => {
          const before = get().rest;
          const after = planBreak(before, from, days, toDateKey());
          set({ rest: after });
          if (after !== before) touched();
          return after !== before;
        },
        endBreak: () => {
          set((s) => ({ rest: endBreak(s.rest, toDateKey()) }));
          touched();
        },
        markAchievementsSeen: () => set((s) => ({ seenAchievements: Object.keys(s.unlocked) })),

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
              active: merged.active ?? [],
              drops: merged.drops ?? [],
              dismissed: merged.dismissed ?? [],
              feedback: merged.feedback ?? {},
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
            set((state) => {
              const completions = [...state.completions, ...remote.filter((c) => !localIds.has(c.id))].sort((a, b) => a.at - b.at);
              // Finished on another device today: no longer in progress here.
              const active = state.active.filter((a) => !completions.some((c) => c.id === `${a.challengeId}_${toDateKey()}`));
              return { completions, active };
            });

            const [unlocked, blocked] = await Promise.all([sync.pullUnlocked(uid), sync.pullBlocked(uid)]);
            set((state) => ({ unlocked: { ...unlocked, ...state.unlocked }, blocked }));

            const privacy = get().privacy;
            await sync.publishProfile(
              uid,
              privacy.publicProfile
                ? {
                    displayName,
                    username,
                    ...(privacy.showBio ? { bio } : {}),
                    ...(privacy.showStreak ? { showStreak: true } : {}),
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
      version: 2,
      migrate,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated, account, syncState, celebration, ...rest }) =>
        Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as unknown as State,
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);
