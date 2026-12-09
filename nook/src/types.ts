export type Tab = "home" | "learn" | "scan" | "planner" | "profile";

export type ExplanationStyle = "simple" | "example" | "step" | "visual" | "detailed";
export type TeachingPersonality = "simple" | "visual" | "step" | "socratic" | "challenge" | "patient";
export type Difficulty = 1 | 2 | 3 | 4 | 5;
export type TextScale = "sm" | "md" | "lg" | "xl";
export type ThemeMode = "light" | "dark" | "system";

export interface Subject {
  id: string;
  name: string;
  emoji: string;
  custom?: boolean;
}

/** A concept inside a subject (e.g. "Quadratic equations" inside Algebra). Mastery is derived, never typed in by hand. */
export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  prerequisiteIds: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: number;
  mode?: TutorMode;
  source?: "server" | "offline";
  quiz?: QuizQuestion[]; // inline quiz the assistant attached to this message
}

export type TutorMode = "explain" | "hint" | "step" | "quiz" | "teach" | "simplify" | "example" | "socratic" | "write" | "code";

export interface Conversation {
  id: string;
  title: string;
  subjectId: string | null;
  topic: string | null;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  personality: TeachingPersonality;
  noteId?: string | null; // a Note this conversation is grounded in, if any
}

export interface Note {
  id: string;
  title: string;
  subjectId: string | null;
  body: string;
  createdAt: number;
  updatedAt: number;
  sourceImage?: string; // data URL, if created from a scan
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  /** SM-2 spaced repetition state. */
  interval: number; // days
  ease: number; // ease factor, starts at 2.5
  reps: number;
  dueAt: number; // epoch ms
  lastResult?: "again" | "hard" | "good" | "easy";
  createdAt: number;
}

export interface Deck {
  id: string;
  name: string;
  subjectId: string | null;
  createdAt: number;
  sourceNoteId?: string;
}

export type QuestionType = "mcq" | "truefalse" | "short" | "fill" | "matching" | "multiselect";

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  choices?: string[];
  /** For "multiselect": the correct choices, comma-separated. Unused (empty) for "matching". */
  answer: string;
  /** Only for "matching": the term/definition pairs to connect. */
  pairs?: { left: string; right: string }[];
  explanation: string;
  subjectId: string | null;
  topic: string;
  difficulty: Difficulty;
}

export interface QuizAttempt {
  id: string;
  questionId: string;
  question: QuizQuestion;
  givenAnswer: string;
  correct: boolean;
  at: number;
}

export interface QuizResult {
  id: string;
  subjectId: string | null;
  topic: string;
  attempts: QuizAttempt[];
  at: number;
  mode: "practice" | "exam";
}

export interface Mistake {
  id: string;
  subjectId: string | null;
  topic: string;
  description: string;
  questionId?: string;
  createdAt: number;
  resolved: boolean;
  reviewCount: number;
}

export type Priority = "low" | "medium" | "high";

export interface Assignment {
  id: string;
  title: string;
  subjectId: string | null;
  dueAt: number;
  estimatedMinutes: number;
  completion: number; // 0-100
  notes: string;
  createdAt: number;
}

export interface StudySession {
  id: string;
  subjectId: string | null;
  topic: string;
  minutes: number;
  at: number;
  kind: "tutor" | "flashcards" | "quiz" | "focus" | "notes" | "scan";
}

export interface ExamPlan {
  id: string;
  subjectId: string | null;
  examName: string;
  examDate: number;
  topics: string[];
  days: { date: number; topic: string; done: boolean }[];
  createdAt: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: number | null;
}

export interface TopicMastery {
  subjectId: string;
  topic: string;
  correct: number;
  total: number;
  lastPracticed: number;
}

/** What the AI "remembers" about the learner — fully visible and erasable from Settings. */
export interface LearningMemory {
  grade: string;
  subjects: string[];
  hardestSubject: string | null;
  explanationStyle: ExplanationStyle;
  notes: string[]; // short free-text facts, e.g. "prefers visual explanations for fractions"
}

export interface Subscription {
  plan: "free" | "monthly" | "yearly";
  startedAt: number | null;
  renewsAt: number | null;
}
