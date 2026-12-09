/**
 * Rule-based writing checks — real pattern detection (passive voice, overlong
 * sentences, repeated words, vague filler), not an LLM grammar model. It
 * flags what it actually finds and nothing more; see tutorEngine.ts's "write"
 * mode for how this is presented honestly as a heuristic, not a verdict.
 */
import { keyTerms } from "./textTools";

export interface WritingIssue {
  type: "passive" | "long-sentence" | "repeated-word" | "weak-word";
  sentence: string;
  note: string;
}

const PASSIVE_RE = /\b(is|are|was|were|be|been|being)\s+\w+ed\b/i;
const WEAK_WORDS = ["very", "really", "just", "actually", "basically", "literally", "thing", "stuff", "kind of", "sort of"];

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
}

export function checkWriting(text: string): WritingIssue[] {
  const issues: WritingIssue[] = [];
  const sentences = splitSentences(text);
  const wordCounts = new Map<string, number>();

  for (const s of sentences) {
    const wordCount = s.split(/\s+/).filter(Boolean).length;
    if (wordCount > 32) {
      issues.push({ type: "long-sentence", sentence: s, note: `${wordCount} words in one sentence — consider splitting it in two.` });
    }
    if (PASSIVE_RE.test(s)) {
      issues.push({ type: "passive", sentence: s, note: "Likely passive voice — try naming who's doing the action." });
    }
    const weak = WEAK_WORDS.find((w) => new RegExp(`\\b${w}\\b`, "i").test(s));
    if (weak) {
      issues.push({ type: "weak-word", sentence: s, note: `"${weak}" adds little here — cut it or be more specific.` });
    }
    for (const w of s.toLowerCase().match(/[a-z']+/g) || []) {
      if (w.length >= 5) wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
    }
  }
  for (const [w, count] of wordCounts) {
    if (count >= 4) issues.push({ type: "repeated-word", sentence: "", note: `"${w}" appears ${count} times — try varying your word choice.` });
  }
  return issues.slice(0, 12);
}

/** Builds a real outline scaffold from the brainstorm text's own key terms, falling back to a generic essay shape only when there's no text to work from. */
export function buildOutline(topic: string, bodyText: string): string {
  const terms = keyTerms(bodyText || topic, 5).map((t) => t.charAt(0).toUpperCase() + t.slice(1));
  const middle = terms.length ? terms : ["Main point", "Supporting evidence", "Counterpoint"];
  const lines = [
    `# ${topic || "Untitled essay"}`,
    "",
    "1. Introduction — hook + thesis statement",
    ...middle.map((t, i) => `${i + 2}. ${t}`),
    `${middle.length + 2}. Conclusion — restate thesis, final takeaway`,
  ];
  return lines.join("\n");
}
