import { create } from "zustand";
import { persist } from "zustand/middleware";
import { debouncedStorage } from "./storage";
import type { ChatMessage, JournalEntry, Measurement, Meal, MyGroup, Post, PostComment, ProfileSection, Tab, TextScale, ThemeId, WidgetId, Workout, WorkoutLog } from "./types";
import type { BackupData } from "./backup";
import { WORKOUTS } from "./data";
import { uid } from "./lib";
import type { NutritionPlan, TrainingPlan } from "./premium";
import { addPeriod, planById, type CardBrand, type Payment, type PlanId, type Subscription } from "./payments";

/* ---------- persisted app data ---------- */

interface DataState {
  name: string;
  onboarded: boolean;
  /** Simulated (test-mode) subscription. */
  subscription: Subscription | null;
  payments: Payment[];
  calorieGoal: number;
  proteinGoal: number;
  carbGoal: number;
  fatGoal: number;
  dailyActiveGoal: number; // minutes
  logs: WorkoutLog[];
  meals: Meal[];
  measurements: Measurement[];
  coachChat: ChatMessage[];
  customWorkouts: Workout[];
  water: Record<string, number>; // glasses per day
  journal: JournalEntry[];
  /** Challenge keys already claimed, and the XP they paid out. */
  claimed: string[];
  bonusXp: number;
  seenAchievements: string[];
  theme: ThemeId;
  textScale: TextScale;
  reduceMotion: boolean;
  haptics: boolean;
  /** Home widgets in display order, and the ones the user hid. */
  widgetOrder: WidgetId[];
  hiddenWidgets: WidgetId[];
  /** Premium perks. */
  trainingPlan: TrainingPlan | null;
  nutritionPlan: NutritionPlan | null;
  /** Challenge id -> the day you joined. */
  challenges: Record<string, string>;
  voice: boolean;
  lastLevelSeen: number;
  /** Community (local preview): friend ids, liked post ids, comments, own posts, groups, challenges. */
  friends: string[];
  likes: string[];
  comments: Record<string, PostComment[]>;
  myPosts: Post[];
  joinedGroups: string[];
  myGroups: MyGroup[];
  commChallenges: Record<string, string>;

  toggleFriend: (id: string) => void;
  toggleLike: (postId: string) => void;
  addComment: (postId: string, text: string, date: string) => void;
  deleteComment: (postId: string, id: string) => void;
  sharePost: (p: Omit<Post, "id">) => void;
  deletePost: (id: string) => void;
  toggleGroup: (id: string) => void;
  createGroup: (name: string, blurb: string) => void;
  deleteGroup: (id: string) => void;
  joinCommChallenge: (id: string, today: string) => void;
  leaveCommChallenge: (id: string) => void;
  setLastLevelSeen: (n: number) => void;

  saveJournal: (e: Omit<JournalEntry, "id">) => void;
  deleteJournal: (id: string) => void;
  claimChallenge: (key: string, xp: number) => void;
  markAchievementsSeen: (ids: string[]) => void;
  setPref: (p: Partial<Pick<DataState, "theme" | "textScale" | "reduceMotion" | "haptics" | "voice">>) => void;
  toggleWidget: (id: WidgetId) => void;
  moveWidget: (id: WidgetId, dir: -1 | 1) => void;
  finishOnboarding: (name: string) => void;
  logWorkout: (l: Omit<WorkoutLog, "id">) => void;
  addMeal: (m: Omit<Meal, "id">) => void;
  removeMeal: (id: string) => void;
  addMeasurement: (m: Measurement) => void;
  setName: (n: string) => void;
  setGoals: (g: Partial<Pick<DataState, "calorieGoal" | "proteinGoal" | "carbGoal" | "fatGoal" | "dailyActiveGoal">>) => void;
  deleteLog: (id: string) => void;
  addCustomWorkout: (w: Workout) => void;
  deleteCustomWorkout: (id: string) => void;
  addWater: (date: string, delta: number) => void;
  restore: (d: BackupData) => void;
  addCoachMsg: (m: Omit<ChatMessage, "id">) => void;
  clearCoach: () => void;
  subscribe: (plan: PlanId, card: { brand: CardBrand; last4: string }, today: string) => void;
  cancelSubscription: () => void;
  resumeSubscription: () => void;
  /** Bill any renewals that came due while the app was closed; ends canceled plans. */
  renewIfDue: (today: string) => void;
  setCalorieGoal: (n: number) => void;
  setTrainingPlan: (p: TrainingPlan | null) => void;
  setNutritionPlan: (p: NutritionPlan | null) => void;
  joinChallenge: (id: string, today: string) => void;
  leaveChallenge: (id: string) => void;
  reset: () => void;
}

const initialData = () => ({
  name: "",
  onboarded: false,
  subscription: null as Subscription | null,
  payments: [] as Payment[],
  calorieGoal: 2500,
  proteinGoal: 150,
  carbGoal: 280,
  fatGoal: 70,
  dailyActiveGoal: 45,
  logs: [] as WorkoutLog[],
  meals: [] as Meal[],
  measurements: [] as Measurement[],
  coachChat: [] as ChatMessage[],
  customWorkouts: [] as Workout[],
  water: {} as Record<string, number>,
  journal: [] as JournalEntry[],
  claimed: [] as string[],
  bonusXp: 0,
  seenAchievements: [] as string[],
  theme: "moon" as ThemeId,
  textScale: "normal" as TextScale,
  reduceMotion: false,
  haptics: true,
  widgetOrder: ["motivation", "rings", "challenges", "week", "upcoming", "recent"] as WidgetId[],
  hiddenWidgets: [] as WidgetId[],
  voice: false,
  lastLevelSeen: 0,
  friends: [] as string[],
  likes: [] as string[],
  comments: {} as Record<string, PostComment[]>,
  myPosts: [] as Post[],
  joinedGroups: [] as string[],
  myGroups: [] as MyGroup[],
  commChallenges: {} as Record<string, string>,
  trainingPlan: null as TrainingPlan | null,
  nutritionPlan: null as NutritionPlan | null,
  challenges: {} as Record<string, string>,
});

export const useApp = create<DataState>()(
  persist(
    (set) => ({
      ...initialData(),
      finishOnboarding: (name) => set({ name: name.trim() || "Athlete", onboarded: true }),
      logWorkout: (l) => set((s) => ({ logs: [...s.logs, { ...l, id: uid() }] })),
      addMeal: (m) => set((s) => ({ meals: [...s.meals, { ...m, id: uid() }] })),
      removeMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id) })),
      addMeasurement: (m) =>
        set((s) => ({
          measurements: [...s.measurements.filter((x) => x.date !== m.date), m].sort((a, b) =>
            a.date.localeCompare(b.date),
          ),
        })),
      setName: (n) => set({ name: n.trim().slice(0, 24) || "Athlete" }),
      setGoals: (g) => set(g),
      deleteLog: (id) => set((s) => ({ logs: s.logs.filter((l) => l.id !== id) })),
      addCustomWorkout: (w) => set((s) => ({ customWorkouts: [{ ...w, custom: true }, ...s.customWorkouts] })),
      deleteCustomWorkout: (id) => set((s) => ({ customWorkouts: s.customWorkouts.filter((w) => w.id !== id) })),
      addWater: (date, delta) =>
        set((s) => ({ water: { ...s.water, [date]: Math.max(0, Math.min(30, (s.water[date] ?? 0) + delta)) } })),
      saveJournal: (e) =>
        set((s) => ({
          journal: [...s.journal.filter((j) => j.date !== e.date), { ...e, id: uid() }].sort((a, b) => a.date.localeCompare(b.date)),
        })),
      deleteJournal: (id) => set((s) => ({ journal: s.journal.filter((j) => j.id !== id) })),
      claimChallenge: (key, xp) =>
        set((s) => (s.claimed.includes(key) ? {} : { claimed: [...s.claimed.slice(-200), key], bonusXp: s.bonusXp + xp })),
      markAchievementsSeen: (ids) => set((s) => ({ seenAchievements: [...new Set([...s.seenAchievements, ...ids])] })),
      setPref: (p) => set(p),
      toggleFriend: (id) => set((s) => ({ friends: s.friends.includes(id) ? s.friends.filter((f) => f !== id) : [...s.friends, id] })),
      toggleLike: (postId) => set((s) => ({ likes: s.likes.includes(postId) ? s.likes.filter((l) => l !== postId) : [...s.likes, postId] })),
      addComment: (postId, text, date) => {
        const t = text.trim().slice(0, 300);
        if (!t) return;
        set((s) => ({ comments: { ...s.comments, [postId]: [...(s.comments[postId] ?? []), { id: uid(), text: t, date }].slice(-50) } }));
      },
      deleteComment: (postId, id) => set((s) => ({ comments: { ...s.comments, [postId]: (s.comments[postId] ?? []).filter((c) => c.id !== id) } })),
      sharePost: (p) =>
        set((s) => (p.logId && s.myPosts.some((x) => x.logId === p.logId) ? {} : { myPosts: [{ ...p, id: uid() }, ...s.myPosts].slice(0, 200) })),
      deletePost: (id) => set((s) => ({ myPosts: s.myPosts.filter((p) => p.id !== id) })),
      toggleGroup: (id) => set((s) => ({ joinedGroups: s.joinedGroups.includes(id) ? s.joinedGroups.filter((g) => g !== id) : [...s.joinedGroups, id] })),
      createGroup: (name, blurb) => {
        const n = name.trim().slice(0, 30);
        if (!n) return;
        set((s) => ({ myGroups: [...s.myGroups, { id: uid(), name: n, blurb: blurb.trim().slice(0, 80) }].slice(0, 20) }));
      },
      deleteGroup: (id) => set((s) => ({ myGroups: s.myGroups.filter((g) => g.id !== id) })),
      joinCommChallenge: (id, today) => set((s) => ({ commChallenges: { ...s.commChallenges, [id]: today } })),
      leaveCommChallenge: (id) =>
        set((s) => {
          const { [id]: _gone, ...rest } = s.commChallenges;
          return { commChallenges: rest };
        }),
      setLastLevelSeen: (n) => set({ lastLevelSeen: n }),
      toggleWidget: (id) =>
        set((s) => ({ hiddenWidgets: s.hiddenWidgets.includes(id) ? s.hiddenWidgets.filter((w) => w !== id) : [...s.hiddenWidgets, id] })),
      moveWidget: (id, dir) =>
        set((s) => {
          const o = [...s.widgetOrder];
          const i = o.indexOf(id);
          const j = i + dir;
          if (i < 0 || j < 0 || j >= o.length) return {};
          [o[i], o[j]] = [o[j], o[i]];
          return { widgetOrder: o };
        }),
      restore: (d) => set({ ...d, onboarded: true }),
      addCoachMsg: (m) => set((s) => ({ coachChat: [...s.coachChat, { ...m, id: uid() }].slice(-40) })),
      clearCoach: () => set({ coachChat: [] }),
      subscribe: (plan, card, today) =>
        set((s) => {
          const p = planById(plan);
          return {
            subscription: { plan, status: "active", startedOn: today, renewsOn: addPeriod(today, p.period), ...card },
            payments: [{ id: uid(), date: today, amount: p.price, plan, ...card }, ...s.payments],
          };
        }),
      cancelSubscription: () => set((s) => (s.subscription ? { subscription: { ...s.subscription, status: "canceled" } } : {})),
      resumeSubscription: () => set((s) => (s.subscription ? { subscription: { ...s.subscription, status: "active" } } : {})),
      renewIfDue: (today) =>
        set((s) => {
          const sub = s.subscription;
          if (!sub || today < sub.renewsOn) return {};
          if (sub.status === "canceled") return { subscription: null };
          const p = planById(sub.plan);
          const charges: Payment[] = [];
          let next = sub.renewsOn;
          // Catch up on every missed renewal (capped, in case the clock is wildly off).
          for (let i = 0; next <= today && i < 60; i++) {
            charges.unshift({ id: uid(), date: next, amount: p.price, plan: sub.plan, brand: sub.brand, last4: sub.last4 });
            next = addPeriod(next, p.period);
          }
          return { subscription: { ...sub, renewsOn: next }, payments: [...charges, ...s.payments] };
        }),
      setCalorieGoal: (n) => set({ calorieGoal: n }),
      setTrainingPlan: (p) => set({ trainingPlan: p }),
      setNutritionPlan: (p) => set({ nutritionPlan: p }),
      joinChallenge: (id, today) => set((s) => ({ challenges: { ...s.challenges, [id]: today } })),
      leaveChallenge: (id) =>
        set((s) => {
          const { [id]: _removed, ...rest } = s.challenges;
          return { challenges: rest };
        }),
      reset: () => {
        set(initialData());
        useNav.setState({ tab: "home", section: "progress", sessionId: null, detailId: null });
      },
    }),
    {
      name: "apex-fitness-v1",
      storage: debouncedStorage<DataState>(),
      version: 3,
      // v0 shipped made-up sample measurements; drop exactly those so only real entries remain.
      migrate: (persisted, version) => {
        const s = (persisted ?? {}) as Partial<DataState>;
        if (version < 1 && Array.isArray(s.measurements)) {
          const sample = new Set(["172|16|55", "171|15.5|56", "169.5|14.8|57", "168.5|14|58", "167.5|13.3|58.5", "166.5|12.6|59.2", "165|12|60"]);
          s.measurements = s.measurements.filter((m) => !sample.has(`${m.weight}|${m.bodyFat}|${m.muscle}`));
        }
        // v1 had a free "premium" on/off toggle with no payment behind it; drop it.
        if (version < 2) {
          delete (s as { premium?: unknown }).premium;
          s.subscription ??= null;
          s.payments ??= [];
        }
        // v3 added Premium perks.
        if (version < 3) {
          s.trainingPlan ??= null;
          s.nutritionPlan ??= null;
          s.challenges ??= {};
        }
        return s as DataState;
      },
    },
  ),
);

/* ---------- ephemeral navigation ---------- */

interface NavState {
  tab: Tab;
  section: ProfileSection;
  sessionId: string | null;
  detailId: string | null;
  go: (tab: Tab, section?: ProfileSection) => void;
  openDetail: (id: string | null) => void;
  startSession: (id: string) => void;
  endSession: () => void;
}

export const useNav = create<NavState>((set) => ({
  tab: "home",
  section: "progress",
  sessionId: null,
  detailId: null,
  go: (tab, section) => set((s) => ({ tab, section: section ?? s.section, detailId: null })),
  openDetail: (id) => set({ detailId: id }),
  startSession: (id) => set({ sessionId: id, detailId: null }),
  endSession: () => set({ sessionId: null }),
}));

/** Custom workouts first, then the built-in library. */
export const allWorkouts = (): Workout[] => [...useApp.getState().customWorkouts, ...WORKOUTS];
export const findWorkout = (id: string): Workout | undefined => allWorkouts().find((w) => w.id === id);
