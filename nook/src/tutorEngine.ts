/**
 * The offline tutor — a real, rule-based engine (no network) used whenever the
 * server AI (api/tutor.ts, Claude) isn't configured or reachable. It is honest
 * about its limits: it can solve math it actually parses (mathSolver.ts), work
 * with text the learner pasted or scanned (textTools.ts), and quiz from the
 * built-in question bank — but it will not invent facts about a topic it has
 * no source for. That's a feature, not a gap: see api/tutor.ts for the
 * full-knowledge path once a key is configured.
 */
import { detectAndSolve } from "./mathSolver";
import { keyTerms, summarize } from "./textTools";
import { checkWriting, buildOutline } from "./writingTools";
import { checkCodeBalance, checkCommonMistakes, extractCodeBlock } from "./codeTools";
import { QUESTION_BANK, subjectName } from "./data";
import { SUBJECTS } from "./data";
import type { QuizQuestion, TeachingPersonality, TutorMode } from "./types";

export interface EngineInput {
  message: string;
  mode: TutorMode;
  personality: TeachingPersonality;
  subjectId: string | null;
  context?: string; // pasted note / scanned text, if any is attached to this conversation
}

export interface EngineOutput {
  text: string;
  quiz?: QuizQuestion[];
}

const OPENERS: Record<TeachingPersonality, string> = {
  simple: "",
  visual: "Picture it like this: ",
  step: "",
  socratic: "",
  challenge: "",
  patient: "No rush — let's take it slow. ",
};

function hasMath(s: string): boolean {
  return /[0-9][x][\s^0-9+\-*/=]|=.*[0-9]|x\s*\^?\s*2|[0-9]+\s*[+\-*/^]\s*[0-9]/.test(s);
}

function bankFor(subjectId: string | null, topicHint: string): QuizQuestion[] {
  const pool = subjectId ? QUESTION_BANK.filter((q) => q.subjectId === subjectId) : QUESTION_BANK;
  if (!topicHint) return pool;
  const hint = topicHint.toLowerCase();
  const narrowed = pool.filter((q) => q.topic.toLowerCase().includes(hint) || q.prompt.toLowerCase().includes(hint));
  return narrowed.length ? narrowed : pool;
}

export function localTutorReply(input: EngineInput): EngineOutput {
  const { message, mode, personality, subjectId, context } = input;
  const opener = OPENERS[personality];
  const subj = subjectName(subjectId, SUBJECTS);

  // --- quiz-me: always answerable, from the bank or from attached context ---
  if (mode === "quiz") {
    const picked = bankFor(subjectId, message).slice(0, 5);
    if (picked.length === 0) {
      return { text: `I don't have practice questions for ${subj} yet — paste some notes or scan a page and I'll build a quiz straight from them.` };
    }
    return { text: `Here's a quick ${subj} quiz pulled from the built-in question bank. Answer each one, then check the explanation.`, quiz: picked };
  }

  // --- writing help: real rule-based checks on the draft text itself ---
  if (mode === "write") {
    const toCheck = context && context.trim().length > 40 ? context : message;
    if (toCheck.trim().length < 20) {
      return {
        text: "Paste a paragraph or two of your draft (or attach a note) and I'll check it for passive voice, run-on sentences, repeated words, and vague filler — or ask for an outline from your brainstorm notes.",
      };
    }
    if (/\boutline\b/i.test(message)) {
      return { text: `Here's a starting outline built from your own notes:\n\n${buildOutline(subj, toCheck)}` };
    }
    const issues = checkWriting(toCheck);
    if (issues.length === 0) {
      return { text: "I didn't catch any of the common issues I check for (passive voice, run-on sentences, repeated words, vague filler) — reads clean. Want me to build an outline instead?" };
    }
    const lines = issues.slice(0, 6).map((iss) => `• ${iss.note}${iss.sentence ? ` ("${iss.sentence.slice(0, 80)}${iss.sentence.length > 80 ? "…" : ""}")` : ""}`);
    return { text: `Here's what stood out (rule-based checks, not a full grammar engine):\n\n${lines.join("\n")}\n\nWant me to turn this into an outline instead?` };
  }

  // --- coding help: static checks only, never claims to run the code ---
  if (mode === "code") {
    const block = extractCodeBlock(message) ?? { code: message, lang: null };
    const issues = [...checkCodeBalance(block.code), ...checkCommonMistakes(block.code)];
    if (issues.length === 0) {
      return { text: "I didn't find any bracket/quote mismatches or the common issues I check for. I can't actually run this code, so if it's still failing, paste the exact error message and I'll help trace it from there." };
    }
    return { text: `Here's what stood out from a quick static check (not a real interpreter — I can't run this):\n\n${issues.slice(0, 8).map((i) => `• ${i.note}`).join("\n")}` };
  }

  // --- math the engine can actually solve ---
  if (hasMath(message)) {
    const result = detectAndSolve(message);
    if (result.kind !== "unsupported") {
      if (mode === "hint") {
        return { text: `${opener}${result.steps[0].text}\n\n${result.steps[0].math}\n\nWant another hint, or should I show the full solution?` };
      }
      if (mode === "step") {
        const lines = result.steps.map((s, i) => `${i + 1}. ${s.text}\n   ${s.math}`).join("\n\n");
        return { text: `${lines}\n\n**${result.answer}**` };
      }
      if (mode === "example") {
        return { text: `Here's a similar problem to try yourself: ${varyProblem(result.input)}\n\nWork through it the same way we just did, then paste your answer and I'll check it.` };
      }
      // explain / simplify / default
      const lines = result.steps.map((s) => s.text).join(" ");
      return { text: `${opener}${lines} So the answer is **${result.answer}**. Want me to walk through it step by step, or give you a similar one to practice?` };
    }
    return {
      text: "I can solve arithmetic, linear equations (like 2x + 3 = 11), and quadratics in ax²+bx+c=0 form directly — this one's outside what I can parse offline. Try rewriting it in one of those forms, or connect the AI Tutor's server key in Settings for full step-by-step help on anything.",
    };
  }

  // --- working from text the learner gave us (notes / scan) ---
  if (context && context.trim().length > 40) {
    if (mode === "simplify") {
      return { text: `${opener}In plain terms: ${summarize(context, 2)}` };
    }
    if (mode === "example") {
      const terms = keyTerms(context, 3);
      return { text: terms.length ? `Here's another angle on ${terms[0]}: think about where you'd actually see it show up in real life, then describe it in your own words — that's usually the fastest way to lock it in.` : "I don't see a clear concept to build another example from — try selecting a specific sentence or term." };
    }
    if (mode === "socratic" || personality === "socratic") {
      const terms = keyTerms(context, 3);
      return { text: `Before I explain — what do you think "${terms[0] ?? "this"}" means, based on what you just read? Give it a shot, even a guess.` };
    }
    const summary = summarize(context, mode === "step" ? 4 : 2);
    const terms = keyTerms(context, 4);
    return {
      text: `${opener}${summary}${terms.length ? `\n\nKey terms here: ${terms.join(", ")}.` : ""}\n\nWant flashcards or a quiz made from this instead?`,
    };
  }

  // --- greetings / small talk ---
  if (/^(hi|hey|hello|yo|sup)\b/i.test(message.trim())) {
    return { text: "Hey! What are you working on — paste some notes, scan a problem, or ask me to quiz you." };
  }

  // --- honest boundary: no source material, no server AI, so no invented facts ---
  return {
    text:
      `I'm running offline right now, so I can solve math I can parse, quiz you from the built-in bank, and work with notes or scans you give me — but I don't have outside facts about "${message.trim().slice(0, 60)}" loaded to explain safely.\n\n` +
      `Paste the relevant notes/textbook text (or scan the page) and I'll explain, summarize, or quiz it properly. For full open-ended tutoring, connect a server AI key in Settings → AI (see the README for the two-line setup).`,
  };
}

function varyProblem(original: string): string {
  // Nudge the numbers so it's a genuinely different problem, not a copy.
  return original.replace(/\d+/g, (n) => String(Math.max(1, parseInt(n, 10) + (Math.random() > 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 3)))));
}

export function tryAnotherWay(lastText: string, personality: TeachingPersonality): string {
  const approaches: Record<TeachingPersonality, string> = {
    simple: "Let me use smaller words: " + summarize(lastText, 1),
    visual: "Try picturing it as a diagram in your head, step connecting to step, instead of as a sentence.",
    step: "Let's break that into even smaller steps — tell me which exact step lost you, and I'll zoom in on just that one.",
    socratic: "Instead of me explaining again — what part specifically doesn't click? Naming it is usually half the battle.",
    challenge: "Since the first explanation didn't land, let's flip it: try explaining it back to me in your own words, and I'll correct just the part that's off.",
    patient: "That's okay — let's slow all the way down and go one small piece at a time.",
  };
  return approaches[personality];
}
