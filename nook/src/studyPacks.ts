/**
 * Study Packs — async sharing between devices (the honest version of "Study
 * Rooms": Nook has no realtime backend, only stateless serverless functions
 * for AI calls, so live simultaneous collaboration isn't something this app
 * can actually do). A pack bundles notes/decks/flashcards/a quiz into a
 * shareable file or compact code; the recipient imports it into their own
 * local data, same validated pattern as the existing full-account backup.
 */
import type { Deck, Flashcard, Note, QuizQuestion } from "./types";

export interface StudyPackEnvelope {
  app: "nook-pack";
  schemaVersion: number;
  createdAt: number;
  title: string;
  data: {
    notes: Note[];
    decks: Deck[];
    flashcards: Flashcard[];
    quizQuestions: QuizQuestion[];
  };
}

export function buildStudyPack(
  title: string,
  notes: Note[],
  decks: Deck[],
  flashcards: Flashcard[],
  quizQuestions: QuizQuestion[],
): StudyPackEnvelope {
  return { app: "nook-pack", schemaVersion: 1, createdAt: Date.now(), title: title.trim() || "Shared study pack", data: { notes, decks, flashcards, quizQuestions } };
}

export function serializeStudyPack(pack: StudyPackEnvelope): string {
  return JSON.stringify(pack, null, 2);
}

export interface PackParseResult {
  ok: boolean;
  pack?: StudyPackEnvelope;
  error?: string;
}

/** Only ever returns known arrays of plausible shape — an imported pack can't inject arbitrary store fields. */
export function parseStudyPack(raw: string): PackParseResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "That doesn't look like valid study-pack data." };
  }
  if (!json || typeof json !== "object") return { ok: false, error: "Unexpected format." };
  const env = json as Partial<StudyPackEnvelope>;
  if (env.app !== "nook-pack" || !env.data || typeof env.data !== "object") {
    return { ok: false, error: "This doesn't look like a Nook study pack." };
  }
  const data = env.data as Partial<StudyPackEnvelope["data"]>;
  const pack: StudyPackEnvelope = {
    app: "nook-pack",
    schemaVersion: 1,
    createdAt: typeof env.createdAt === "number" ? env.createdAt : Date.now(),
    title: typeof env.title === "string" && env.title.trim() ? env.title : "Shared study pack",
    data: {
      notes: Array.isArray(data.notes) ? data.notes : [],
      decks: Array.isArray(data.decks) ? data.decks : [],
      flashcards: Array.isArray(data.flashcards) ? data.flashcards : [],
      quizQuestions: Array.isArray(data.quizQuestions) ? data.quizQuestions : [],
    },
  };
  const total = pack.data.notes.length + pack.data.decks.length + pack.data.flashcards.length + pack.data.quizQuestions.length;
  if (total === 0) return { ok: false, error: "This study pack is empty." };
  return { ok: true, pack };
}

// --- Compact share code: base64url of the JSON, for copy/paste between devices ---

export function encodePackCode(pack: StudyPackEnvelope): string {
  const json = JSON.stringify(pack);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodePackCode(code: string): PackParseResult {
  try {
    const b64 = code.trim().replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = decodeURIComponent(escape(atob(padded)));
    return parseStudyPack(json);
  } catch {
    return { ok: false, error: "That share code looks corrupted or incomplete." };
  }
}
