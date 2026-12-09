/**
 * Local, offline text tools used to turn notes into study material without
 * calling any AI: extractive summarization (word-frequency sentence scoring),
 * keyword extraction, flashcard generation and fill-in-the-blank quiz
 * generation. These are real, deterministic algorithms — not an LLM, so don't
 * expect them to reason about meaning. When a server AI key is configured,
 * the richer versions in api/tutor.ts are used instead (see store.ts callers).
 */
import { uid } from "./lib";
import type { QuizQuestion } from "./types";

const STOPWORDS = new Set(
  "a an the and or but if then so because as of to in on for with at by from this that these those is are was were be been being it its it's he she they them his her their our your my we you i not no do does did can could will would should may might must than also very more most much many such into over under again further once here there when where why how all any both each few other some such only own same so than too very".split(
    " ",
  ),
);

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
}

function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9']+/g) || []).filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/** Word-frequency map, used both for summarizing and for picking key terms. */
function termFrequency(text: string): Map<string, number> {
  const freq = new Map<string, number>();
  for (const w of words(text)) freq.set(w, (freq.get(w) ?? 0) + 1);
  return freq;
}

/** Extractive summary: scores each sentence by the frequency of its words, keeps the top N in original order. */
export function summarize(text: string, maxSentences = 4): string {
  const sentences = splitSentences(text);
  if (sentences.length <= maxSentences) return sentences.join(" ");
  const freq = termFrequency(text);
  const scored = sentences.map((s, idx) => {
    const sw = words(s);
    const score = sw.length ? sw.reduce((sum, w) => sum + (freq.get(w) ?? 0), 0) / sw.length : 0;
    return { s, idx, score };
  });
  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.idx - b.idx);
  return top.map((t) => t.s).join(" ");
}

/** Top keywords by frequency, capitalized candidates (proper nouns / defined terms) boosted. */
export function keyTerms(text: string, max = 8): string[] {
  const freq = termFrequency(text);
  const capBoost = new Map<string, number>();
  for (const m of text.match(/\b[A-Z][a-z]{2,}\b/g) || []) {
    const w = m.toLowerCase();
    if (!STOPWORDS.has(w)) capBoost.set(w, (capBoost.get(w) ?? 0) + 2);
  }
  const combined = new Map(freq);
  for (const [w, boost] of capBoost) combined.set(w, (combined.get(w) ?? 0) + boost);
  return [...combined.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([w]) => w);
}

/** Definition-style sentences: "X is/are/means/refers to Y" — good flashcard and term material. */
export function definitionSentences(text: string): { term: string; def: string }[] {
  const out: { term: string; def: string }[] = [];
  for (const s of splitSentences(text)) {
    const m = s.match(/^([A-Z][\w\s'-]{2,40}?)\s+(?:is|are|means|refers to|is defined as)\s+(.+)$/);
    if (m) out.push({ term: m[1].trim(), def: m[2].replace(/\.$/, "").trim() });
  }
  return out;
}

export interface GeneratedCard {
  front: string;
  back: string;
}

/** Turns note text into front/back flashcards: definitions first, then a fallback cloze on key terms. */
export function generateFlashcards(text: string, max = 10): GeneratedCard[] {
  const cards: GeneratedCard[] = [];
  for (const { term, def } of definitionSentences(text)) {
    cards.push({ front: `What is ${term}?`, back: def.charAt(0).toUpperCase() + def.slice(1) });
    if (cards.length >= max) return cards;
  }
  // Fallback: cloze-delete the top keyword out of the sentence it appears in.
  const sentences = splitSentences(text);
  const terms = keyTerms(text, max * 2);
  for (const term of terms) {
    if (cards.length >= max) break;
    const sentence = sentences.find((s) => new RegExp(`\\b${term}\\b`, "i").test(s) && s.length < 180);
    if (!sentence) continue;
    const blanked = sentence.replace(new RegExp(`\\b${term}\\b`, "i"), "_____");
    if (blanked === sentence) continue;
    cards.push({ front: blanked, back: term });
  }
  return cards;
}

/** Turns note text into a fill-in-the-blank + short-answer quiz. Real generation, not an answer bank lookup. */
export function generateQuizFromText(text: string, subjectId: string | null, topic: string, max = 8): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  const terms = keyTerms(text, max * 2);
  const sentences = splitSentences(text);
  for (const term of terms) {
    if (out.length >= max) break;
    const sentence = sentences.find((s) => new RegExp(`\\b${term}\\b`, "i").test(s) && s.length < 200);
    if (!sentence) continue;
    const blanked = sentence.replace(new RegExp(`\\b${term}\\b`, "i"), "_____");
    if (blanked === sentence) continue;
    out.push({
      id: uid(),
      type: "fill",
      prompt: blanked,
      answer: term,
      explanation: sentence,
      subjectId,
      topic,
      difficulty: 2,
    });
  }
  const defs = definitionSentences(text);
  for (const { term, def } of defs) {
    if (out.length >= max) break;
    // Build a 4-option MCQ: the real definition plus three other terms' definitions as distractors.
    const distractors = defs.filter((d) => d.term !== term).map((d) => d.def);
    const choices = shuffle([def, ...distractors.slice(0, 3)]).map((c) => c.charAt(0).toUpperCase() + c.slice(1));
    out.push({
      id: uid(),
      type: choices.length > 1 ? "mcq" : "short",
      prompt: `What is ${term}?`,
      choices: choices.length > 1 ? choices : undefined,
      answer: def.charAt(0).toUpperCase() + def.slice(1),
      explanation: `${term} — ${def}.`,
      subjectId,
      topic,
      difficulty: 2,
    });
  }
  const matching = generateMatchingQuestion(text, subjectId, topic);
  if (matching && out.length < max) out.push(matching);
  return out.slice(0, max);
}

/**
 * One "match the term to its definition" question built straight from the
 * same real definition sentences used for flashcards/MCQs — never invented
 * pairings. Only returned when there's enough real material (>=3 pairs).
 */
export function generateMatchingQuestion(text: string, subjectId: string | null, topic: string, pairCount = 4): QuizQuestion | null {
  const defs = definitionSentences(text);
  if (defs.length < 3) return null;
  const pairs = defs.slice(0, pairCount).map((d) => ({ left: d.term, right: d.def.charAt(0).toUpperCase() + d.def.slice(1) }));
  return {
    id: uid(),
    type: "matching",
    prompt: "Match each term to its definition.",
    pairs,
    answer: "",
    explanation: pairs.map((p) => `${p.left} — ${p.right}`).join(" | "),
    subjectId,
    topic,
    difficulty: 2,
  };
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface StudyGuide {
  overview: string;
  concepts: string[];
  terms: { term: string; def: string }[];
  practiceQuestions: QuizQuestion[];
}

export function buildStudyGuide(text: string, subjectId: string | null, topic: string): StudyGuide {
  return {
    overview: summarize(text, 3),
    concepts: keyTerms(text, 6).map((t) => t.charAt(0).toUpperCase() + t.slice(1)),
    terms: definitionSentences(text).slice(0, 8),
    practiceQuestions: generateQuizFromText(text, subjectId, topic, 5),
  };
}

export interface MindMapNode {
  id: string;
  label: string;
  children: MindMapNode[];
}

/** Builds a two-level mind map from markdown-ish headings, or falls back to keyword clusters. */
export function buildMindMap(title: string, text: string): MindMapNode {
  const headingLines = text.split("\n").filter((l) => /^#{1,3}\s+/.test(l.trim()));
  if (headingLines.length >= 2) {
    const root: MindMapNode = { id: uid(), label: title, children: [] };
    for (const line of headingLines) {
      root.children.push({ id: uid(), label: line.replace(/^#{1,3}\s+/, "").trim(), children: [] });
    }
    return root;
  }
  const terms = keyTerms(text, 6);
  return {
    id: uid(),
    label: title,
    children: terms.map((t) => ({ id: uid(), label: t.charAt(0).toUpperCase() + t.slice(1), children: [] })),
  };
}
