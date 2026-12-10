import { create } from "zustand";
import { persist } from "zustand/middleware";
import { debouncedStorage } from "./storage";
import { uid, startOfDay, DAY_MS } from "./lib";
import { applyGrade, newCardState, type Grade } from "./srs";
import { XP } from "./gamify";
import type {
  ActiveProject,
  Assignment,
  ChatMessage,
  Conversation,
  Deck,
  ExamPlan,
  ExplanationStyle,
  Flashcard,
  Mistake,
  Note,
  QuizAttempt,
  QuizResult,
  Subject,
  StudySession,
  Subscription,
  Tab,
  TeachingPersonality,
  TextScale,
  ThemeMode,
  VisualLesson,
} from "./types";
import { SUBJECTS } from "./data";

interface DataState {
  schemaVersion: number;
  onboarded: boolean;
  name: string;
  grade: string;
  mySubjects: string[];
  customSubjects: Subject[];
  hardestSubject: string | null;
  explanationStyle: ExplanationStyle;
  teachingPersonality: TeachingPersonality;

  theme: ThemeMode;
  textScale: TextScale;
  reduceMotion: boolean;
  highContrast: boolean;
  voiceEnabled: boolean;
  notificationsEnabled: boolean;
  aiMemoryEnabled: boolean;
  memoryNotes: string[];
  dailyGoalMinutes: number;

  conversations: Conversation[];
  activeConversationId: string | null;
  notes: Note[];
  decks: Deck[];
  flashcards: Flashcard[];
  quizResults: QuizResult[];
  mistakes: Mistake[];
  assignments: Assignment[];
  studySessions: StudySession[];
  examPlans: ExamPlan[];
  lessons: VisualLesson[];
  academyProjects: ActiveProject[];
  unlockedAchievements: string[];
  xp: number;
  lastContinue: { subjectId: string | null; topic: string | null; conversationId: string | null } | null;
  dismissedRecommendationIds: string[];

  subscription: Subscription;
  usageDate: string;
  usage: { aiMessages: number; scans: number; flashcardGens: number };

  activeTab: Tab;
}

interface Actions {
  setActiveTab: (t: Tab) => void;
  completeOnboarding: (d: { name: string; grade: string; subjects: string[]; hardestSubject: string | null; explanationStyle: ExplanationStyle }) => void;
  setTheme: (t: ThemeMode) => void;
  setTextScale: (t: TextScale) => void;
  setReduceMotion: (b: boolean) => void;
  setHighContrast: (b: boolean) => void;
  setVoiceEnabled: (b: boolean) => void;
  setNotificationsEnabled: (b: boolean) => void;
  setTeachingPersonality: (p: TeachingPersonality) => void;
  setExplanationStyle: (s: ExplanationStyle) => void;
  setDailyGoalMinutes: (n: number) => void;
  addCustomSubject: (name: string, emoji: string) => string;

  toggleAiMemory: (b: boolean) => void;
  addMemoryNote: (note: string) => void;
  clearMemory: () => void;

  createConversation: (subjectId: string | null, topic: string | null, personality?: TeachingPersonality) => string;
  addMessage: (conversationId: string, msg: Omit<ChatMessage, "id" | "at">) => void;
  setActiveConversation: (id: string | null) => void;
  deleteConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => void;
  setConversationNote: (id: string, noteId: string | null) => void;
  setConversationPersonality: (id: string, personality: TeachingPersonality) => void;

  addNote: (n: Omit<Note, "id" | "createdAt" | "updatedAt">) => string;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;

  createDeck: (name: string, subjectId: string | null, sourceNoteId?: string) => string;
  deleteDeck: (id: string) => void;
  addFlashcard: (deckId: string, front: string, back: string) => void;
  addFlashcards: (deckId: string, cards: { front: string; back: string }[]) => void;
  deleteFlashcard: (id: string) => void;
  gradeFlashcard: (id: string, grade: Grade) => void;

  recordQuizResult: (subjectId: string | null, topic: string, attempts: QuizAttempt[], mode?: "practice" | "exam") => void;
  addMistake: (m: Omit<Mistake, "id" | "createdAt" | "resolved" | "reviewCount">) => void;
  resolveMistake: (id: string) => void;
  deleteMistake: (id: string) => void;

  addAssignment: (a: Omit<Assignment, "id" | "createdAt">) => void;
  updateAssignment: (id: string, patch: Partial<Assignment>) => void;
  deleteAssignment: (id: string) => void;

  logStudySession: (s: Omit<StudySession, "id" | "at"> & { at?: number }) => void;

  createExamPlan: (p: Omit<ExamPlan, "id" | "createdAt">) => void;
  updateExamPlan: (id: string, patch: Partial<ExamPlan>) => void;
  deleteExamPlan: (id: string) => void;

  addLesson: (l: Omit<VisualLesson, "id" | "createdAt">) => string;
  deleteLesson: (id: string) => void;

  startAcademyProject: (templateId: string) => string;
  updateAcademyProject: (id: string, patch: Partial<ActiveProject>) => void;
  deleteAcademyProject: (id: string) => void;

  unlockAchievement: (id: string) => void;
  addXp: (n: number) => void;

  setLastContinue: (c: { subjectId: string | null; topic: string | null; conversationId: string | null }) => void;
  dismissRecommendation: (id: string) => void;

  subscribeplan: (plan: "monthly" | "yearly") => void;
  cancelPlan: () => void;
  bumpUsage: (kind: "aiMessages" | "scans" | "flashcardGens") => void;
  resetUsageIfNewDay: () => void;

  resetAllData: () => void;
  importState: (data: Partial<DataState>) => void;
}

export type Store = DataState & Actions;

const todayKey = () => new Date().toISOString().slice(0, 10);

const initialData: DataState = {
  schemaVersion: 1,
  onboarded: false,
  name: "",
  grade: GRADES_DEFAULT(),
  mySubjects: [],
  customSubjects: [],
  hardestSubject: null,
  explanationStyle: "simple",
  teachingPersonality: "step",

  theme: "system",
  textScale: "md",
  reduceMotion: false,
  highContrast: false,
  voiceEnabled: true,
  notificationsEnabled: true,
  aiMemoryEnabled: true,
  memoryNotes: [],
  dailyGoalMinutes: 30,

  conversations: [],
  activeConversationId: null,
  notes: [],
  decks: [],
  flashcards: [],
  quizResults: [],
  mistakes: [],
  assignments: [],
  studySessions: [],
  examPlans: [],
  lessons: [],
  academyProjects: [],
  unlockedAchievements: [],
  xp: 0,
  lastContinue: null,
  dismissedRecommendationIds: [],

  subscription: { plan: "free", startedAt: null, renewsAt: null },
  usageDate: todayKey(),
  usage: { aiMessages: 0, scans: 0, flashcardGens: 0 },

  activeTab: "home",
};

function GRADES_DEFAULT() {
  return "9th grade";
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialData,

      setActiveTab: (t) => set({ activeTab: t }),

      completeOnboarding: (d) =>
        set({
          onboarded: true,
          name: d.name || "there",
          grade: d.grade,
          mySubjects: d.subjects,
          hardestSubject: d.hardestSubject,
          explanationStyle: d.explanationStyle,
          memoryNotes: d.hardestSubject ? [`Finds ${d.hardestSubject} the hardest subject.`] : [],
        }),

      setTheme: (t) => set({ theme: t }),
      setTextScale: (t) => set({ textScale: t }),
      setReduceMotion: (b) => set({ reduceMotion: b }),
      setHighContrast: (b) => set({ highContrast: b }),
      setVoiceEnabled: (b) => set({ voiceEnabled: b }),
      setNotificationsEnabled: (b) => set({ notificationsEnabled: b }),
      setTeachingPersonality: (p) => set({ teachingPersonality: p }),
      setExplanationStyle: (s) => set({ explanationStyle: s }),
      setDailyGoalMinutes: (n) => set({ dailyGoalMinutes: n }),
      addCustomSubject: (name, emoji) => {
        const id = "custom-" + uid();
        set((s) => ({ customSubjects: [...s.customSubjects, { id, name, emoji, custom: true }], mySubjects: [...s.mySubjects, id] }));
        return id;
      },

      toggleAiMemory: (b) => set({ aiMemoryEnabled: b }),
      addMemoryNote: (note) =>
        set((s) => (s.aiMemoryEnabled ? { memoryNotes: [...s.memoryNotes, note].slice(-30) } : {})),
      clearMemory: () => set({ memoryNotes: [] }),

      createConversation: (subjectId, topic, personality) => {
        const id = uid();
        const convo: Conversation = {
          id,
          title: topic || "New conversation",
          subjectId,
          topic,
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          personality: personality ?? get().teachingPersonality,
        };
        set((s) => ({ conversations: [convo, ...s.conversations], activeConversationId: id }));
        return id;
      },
      addMessage: (conversationId, msg) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === conversationId
              ? { ...c, updatedAt: Date.now(), messages: [...c.messages, { ...msg, id: uid(), at: Date.now() }] }
              : c,
          ),
        })),
      setActiveConversation: (id) => set({ activeConversationId: id }),
      deleteConversation: (id) =>
        set((s) => ({ conversations: s.conversations.filter((c) => c.id !== id), activeConversationId: s.activeConversationId === id ? null : s.activeConversationId })),
      renameConversation: (id, title) => set((s) => ({ conversations: s.conversations.map((c) => (c.id === id ? { ...c, title } : c)) })),
      setConversationNote: (id, noteId) => set((s) => ({ conversations: s.conversations.map((c) => (c.id === id ? { ...c, noteId } : c)) })),
      setConversationPersonality: (id, personality) => set((s) => ({ conversations: s.conversations.map((c) => (c.id === id ? { ...c, personality } : c)) })),

      addNote: (n) => {
        const id = uid();
        const note: Note = { ...n, id, createdAt: Date.now(), updatedAt: Date.now() };
        set((s) => ({ notes: [note, ...s.notes] }));
        get().addXp(XP.noteCreated);
        return id;
      },
      updateNote: (id, patch) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)) })),
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      createDeck: (name, subjectId, sourceNoteId) => {
        const id = uid();
        set((s) => ({ decks: [...s.decks, { id, name, subjectId, createdAt: Date.now(), sourceNoteId }] }));
        return id;
      },
      deleteDeck: (id) => set((s) => ({ decks: s.decks.filter((d) => d.id !== id), flashcards: s.flashcards.filter((c) => c.deckId !== id) })),
      addFlashcard: (deckId, front, back) =>
        set((s) => ({ flashcards: [...s.flashcards, { id: uid(), deckId, front, back, createdAt: Date.now(), ...newCardState() }] })),
      addFlashcards: (deckId, cards) =>
        set((s) => ({
          flashcards: [...s.flashcards, ...cards.map((c) => ({ id: uid(), deckId, front: c.front, back: c.back, createdAt: Date.now(), ...newCardState() }))],
        })),
      deleteFlashcard: (id) => set((s) => ({ flashcards: s.flashcards.filter((c) => c.id !== id) })),
      gradeFlashcard: (id, grade) => {
        set((s) => ({ flashcards: s.flashcards.map((c) => (c.id === id ? applyGrade(c, grade) : c)) }));
        get().addXp(XP.flashcardReview);
      },

      recordQuizResult: (subjectId, topic, attempts, mode = "practice") => {
        const result: QuizResult = { id: uid(), subjectId, topic, attempts, at: Date.now(), mode };
        set((s) => ({ quizResults: [...s.quizResults, result] }));
        const correct = attempts.filter((a) => a.correct).length;
        get().addXp(attempts.length * XP.quizQuestion + correct * XP.quizCorrect);
        for (const a of attempts) {
          if (!a.correct) {
            get().addMistake({ subjectId, topic, description: `Missed: "${a.question.prompt}"`, questionId: a.questionId });
          }
        }
      },
      addMistake: (m) => set((s) => ({ mistakes: [{ ...m, id: uid(), createdAt: Date.now(), resolved: false, reviewCount: 0 }, ...s.mistakes] })),
      resolveMistake: (id) => set((s) => ({ mistakes: s.mistakes.map((m) => (m.id === id ? { ...m, resolved: true } : m)) })),
      deleteMistake: (id) => set((s) => ({ mistakes: s.mistakes.filter((m) => m.id !== id) })),

      addAssignment: (a) => set((s) => ({ assignments: [...s.assignments, { ...a, id: uid(), createdAt: Date.now() }] })),
      updateAssignment: (id, patch) => set((s) => ({ assignments: s.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
      deleteAssignment: (id) => set((s) => ({ assignments: s.assignments.filter((a) => a.id !== id) })),

      logStudySession: (sess) => {
        set((s) => ({ studySessions: [...s.studySessions, { ...sess, id: uid(), at: sess.at ?? Date.now() }] }));
        get().addXp(sess.kind === "focus" ? sess.minutes * XP.focusSessionMinute : Math.round(sess.minutes * 1.5));
      },

      createExamPlan: (p) => set((s) => ({ examPlans: [...s.examPlans, { ...p, id: uid(), createdAt: Date.now() }] })),
      updateExamPlan: (id, patch) => set((s) => ({ examPlans: s.examPlans.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      deleteExamPlan: (id) => set((s) => ({ examPlans: s.examPlans.filter((p) => p.id !== id) })),

      addLesson: (l) => {
        const id = uid();
        set((s) => ({ lessons: [{ ...l, id, createdAt: Date.now() }, ...s.lessons] }));
        return id;
      },
      deleteLesson: (id) => set((s) => ({ lessons: s.lessons.filter((l) => l.id !== id) })),

      startAcademyProject: (templateId) => {
        const id = uid();
        const project: ActiveProject = {
          id,
          templateId,
          startedAt: Date.now(),
          updatedAt: Date.now(),
          currentCheckpointIndex: 0,
          checkpointSubmissions: {},
          completedCheckpointIds: [],
        };
        set((s) => ({ academyProjects: [project, ...s.academyProjects] }));
        return id;
      },
      updateAcademyProject: (id, patch) =>
        set((s) => ({ academyProjects: s.academyProjects.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p)) })),
      deleteAcademyProject: (id) => set((s) => ({ academyProjects: s.academyProjects.filter((p) => p.id !== id) })),

      unlockAchievement: (id) => set((s) => (s.unlockedAchievements.includes(id) ? {} : { unlockedAchievements: [...s.unlockedAchievements, id] })),
      addXp: (n) => set((s) => ({ xp: Math.max(0, s.xp + n) })),

      setLastContinue: (c) => set({ lastContinue: c }),
      dismissRecommendation: (id) => set((s) => (s.dismissedRecommendationIds.includes(id) ? {} : { dismissedRecommendationIds: [...s.dismissedRecommendationIds, id] })),

      subscribeplan: (plan) => {
        const period = plan === "monthly" ? 30 : 365;
        set({ subscription: { plan, startedAt: Date.now(), renewsAt: Date.now() + period * DAY_MS } });
      },
      cancelPlan: () => set({ subscription: { plan: "free", startedAt: null, renewsAt: null } }),
      bumpUsage: (kind) => {
        get().resetUsageIfNewDay();
        set((s) => ({ usage: { ...s.usage, [kind]: s.usage[kind] + 1 } }));
      },
      resetUsageIfNewDay: () => {
        const key = todayKey();
        if (get().usageDate !== key) set({ usageDate: key, usage: { aiMessages: 0, scans: 0, flashcardGens: 0 } });
      },

      resetAllData: () => set({ ...initialData, usageDate: todayKey() }),
      importState: (data) => set((s) => ({ ...s, ...data })),
    }),
    {
      name: "nook-store",
      storage: debouncedStorage(),
      version: 1,
    },
  ),
);

export function allSubjects(): Subject[] {
  return SUBJECTS;
}
export function useAllSubjects(): Subject[] {
  const custom = useStore((s) => s.customSubjects);
  return [...SUBJECTS, ...custom];
}
export function startOfToday(): number {
  return startOfDay(Date.now());
}
