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
  drawing?: DrawAction[]; // freehand strokes drawn directly on the note's canvas
  images?: string[]; // embedded image data URLs
  audioClips?: NoteAudioClip[]; // voice memos recorded in the note
}

export interface NoteAudioClip {
  id: string;
  dataUrl: string;
  durationSec: number;
  createdAt: number;
}

/** A learner's in-progress or finished run through a Build Anything Academy project template. */
export interface ActiveProject {
  id: string;
  templateId: string;
  startedAt: number;
  updatedAt: number;
  currentCheckpointIndex: number;
  checkpointSubmissions: Record<string, string>; // checkpoint id -> what the learner wrote/pasted
  completedCheckpointIds: string[];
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
  kind: "tutor" | "flashcards" | "quiz" | "focus" | "notes" | "scan" | "project";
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

/**
 * Visual lesson / animated whiteboard data model.
 *
 * Coordinates for every DrawAction are in a resolution-independent 0-100
 * virtual unit space (x/y as % of board width/height) — the renderer scales
 * to the real canvas, so authoring never depends on pixel sizes.
 */
export type DrawActionType = "line" | "arrow" | "connector" | "rect" | "circle" | "polygon" | "point" | "path" | "axes" | "text" | "equation" | "label" | "highlight";

export interface DrawAction {
  id: string;
  type: DrawActionType;
  at: number; // ms from section start when this action begins drawing
  duration: number; // ms for the draw-in animation (0 = appears instantly)
  x?: number;
  y?: number;
  x2?: number;
  y2?: number;
  w?: number;
  h?: number;
  r?: number;
  points?: { x: number; y: number }[];
  text?: string;
  fontSize?: number;
  color?: "ink" | "accent" | "green" | "amber" | "red" | "gold";
  fill?: boolean;
}

export interface LessonSection {
  id: string;
  title: string;
  narration: string;
  durationMs: number;
  actions: DrawAction[];
  vocabulary?: { term: string; def: string }[];
  knowledgeCheck?: QuizQuestion;
}

/** Where a lesson's content came from — always disclosed, never silently invented. */
export type LessonSource = "builtin" | "math" | "notes" | "ai";

export interface VisualLesson {
  id: string;
  topic: string;
  subjectId: string | null;
  source: LessonSource;
  sections: LessonSection[];
  takeaways: string[];
  difficulty: Difficulty;
  createdAt: number;
}
