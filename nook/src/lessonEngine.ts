/**
 * Offline visual-lesson builder — no network, no fabricated facts. Three real
 * sources, each honestly tagged:
 *
 *  - "builtin": a small set of hand-authored, fact-checked flagship lessons
 *    (same epistemic status as data.ts's QUESTION_BANK — static content I
 *    wrote and checked, not AI-generated), plus a generic math-derivation
 *    lesson built from mathSolver.ts's real solve steps for ANY equation it
 *    can parse.
 *  - "notes": built from text the learner actually gave us (a note, a scan,
 *    pasted source), using the same real extraction as textTools.ts.
 *
 * A bare topic with no attached source and no supported math — "teach me
 * World War II" with nothing else to go on — has no honest offline lesson:
 * buildOfflineLesson() returns null, and the caller should either send it to
 * the configured server AI (lessonApi.ts) or say plainly there's nothing to
 * build it from, exactly like tutorEngine.ts already does for open chat.
 */
import { uid } from "./lib";
import { detectAndSolve } from "./mathSolver";
import { definitionSentences, keyTerms, summarize } from "./textTools";
import type { DrawAction, LessonSection, VisualLesson } from "./types";

type DrawOpts = Partial<Omit<DrawAction, "id" | "type" | "at" | "duration">>;
type NewLesson = Omit<VisualLesson, "id" | "createdAt">;

/** Sequences actions one after another so every `at` is derived from real prior durations — never an arbitrary guess. */
export function timeline(startGap = 250) {
  let t = 0;
  return {
    place(duration: number): number {
      const at = t;
      t += duration + startGap;
      return at;
    },
    cursor: () => t,
  };
}

export function wordsToMs(text: string, minMs = 2200): number {
  return Math.max(minMs, Math.round((text.split(/\s+/).filter(Boolean).length / 2.3) * 1000));
}

let seq = 0;
export function action(type: DrawAction["type"], at: number, duration: number, opts: DrawOpts = {}): DrawAction {
  seq++;
  return { id: `a${seq}-${uid()}`, type, at, duration, ...opts };
}

function fractionBar(x: number, y: number, w: number, h: number, segments: number, shaded: number, tl: ReturnType<typeof timeline>): DrawAction[] {
  const out: DrawAction[] = [];
  const segW = w / segments;
  for (let i = 0; i < segments; i++) {
    const at = tl.place(260);
    out.push(action("rect", at, 260, { x: x + i * segW, y, w: segW, h, color: "ink", fill: i < shaded }));
  }
  return out;
}

/* ============================== flagship lessons ============================== */

function pythagoreanLesson(): NewLesson {
  const A = { x: 20, y: 55 }, B = { x: 20, y: 15 }, C = { x: 70, y: 55 };
  const t1 = timeline();
  const setup: LessonSection = {
    id: uid(),
    title: "The Setup",
    narration:
      "Let's look at a right triangle — a triangle with one 90-degree angle. The two shorter sides are called the legs, and the longest side, opposite the right angle, is called the hypotenuse.",
    durationMs: 0,
    actions: [
      action("polygon", t1.place(1600), 1600, { points: [A, B, C], color: "ink" }),
      action("rect", t1.place(300), 300, { x: 20, y: 50, w: 5, h: 5, color: "ink" }),
      action("label", t1.place(400), 400, { x: 12, y: 32, text: "a", color: "accent", fontSize: 4 }),
      action("label", t1.place(400), 400, { x: 43, y: 58, text: "b", color: "accent", fontSize: 4 }),
      action("label", t1.place(400), 400, { x: 46, y: 28, text: "c", color: "accent", fontSize: 4 }),
    ],
    vocabulary: [
      { term: "Leg", def: "One of the two shorter sides of a right triangle, forming the right angle." },
      { term: "Hypotenuse", def: "The longest side of a right triangle, opposite the right angle." },
    ],
  };
  setup.durationMs = t1.cursor();

  const t2 = timeline();
  const theorem: LessonSection = {
    id: uid(),
    title: "The Theorem",
    narration: "The Pythagorean theorem says the square of the hypotenuse equals the sum of the squares of the two legs.",
    durationMs: 0,
    actions: [action("equation", t2.place(900), 900, { x: 22, y: 25, text: "a² + b² = c²", fontSize: 6.5, color: "accent" })],
  };
  theorem.durationMs = t2.cursor();

  const t3 = timeline();
  const example: LessonSection = {
    id: uid(),
    title: "A Worked Example",
    narration: "Say a = 3 and b = 4. Then c squared equals 3 squared plus 4 squared, which is 9 plus 16, which is 25 — so c = 5. That's the classic 3-4-5 right triangle.",
    durationMs: 0,
    actions: [
      action("polygon", t3.place(1000), 1000, { points: [A, B, C], color: "ink" }),
      action("label", t3.place(350), 350, { x: 12, y: 32, text: "4", color: "accent", fontSize: 4 }),
      action("label", t3.place(350), 350, { x: 43, y: 58, text: "3", color: "accent", fontSize: 4 }),
      action("label", t3.place(350), 350, { x: 46, y: 28, text: "?", color: "accent", fontSize: 4 }),
      action("equation", t3.place(700), 700, { x: 10, y: 58, text: "3² + 4² = 9 + 16 = 25", fontSize: 3.6, color: "ink" }),
      action("equation", t3.place(700), 700, { x: 10, y: 66, text: "c = 5", fontSize: 4.2, color: "green" }),
    ],
    knowledgeCheck: {
      id: uid(),
      type: "mcq",
      prompt: "In a 3-4-5 right triangle, what is the hypotenuse?",
      choices: ["3", "4", "5", "7"],
      answer: "5",
      explanation: "c² = 3² + 4² = 9 + 16 = 25, so c = √25 = 5.",
      subjectId: "math",
      topic: "Pythagorean theorem",
      difficulty: 2,
    },
  };
  example.durationMs = t3.cursor();

  return {
    topic: "Pythagorean theorem",
    subjectId: "math",
    source: "builtin",
    difficulty: 2,
    sections: [setup, theorem, example],
    takeaways: ["The Pythagorean theorem only applies to right triangles.", "a² + b² = c² — c is always the hypotenuse.", "3-4-5 and 5-12-13 are common whole-number right triangles."],
  };
}

function fractionsLesson(): NewLesson {
  const t1 = timeline();
  const problemBars = [...fractionBar(10, 15, 40, 9, 4, 1, t1), ...fractionBar(10, 32, 42, 9, 6, 1, t1)];
  const problem: LessonSection = {
    id: uid(),
    title: "The Problem",
    narration: "Let's add 1/4 and 1/6. These fractions have different denominators, so we can't add the numerators directly yet.",
    durationMs: 0,
    actions: [...problemBars, action("label", t1.place(300), 300, { x: 10, y: 25, text: "1/4", fontSize: 3.2, color: "accent" }), action("label", t1.place(300), 300, { x: 10, y: 42, text: "1/6", fontSize: 3.2, color: "accent" })],
    vocabulary: [{ term: "Common denominator", def: "A shared multiple of two denominators, letting their fractions be added directly." }],
  };
  problem.durationMs = t1.cursor();

  const t2 = timeline();
  const lcd: LessonSection = {
    id: uid(),
    title: "Common Denominator",
    narration: "The least common denominator of 4 and 6 is 12. 1/4 becomes 3/12, and 1/6 becomes 2/12.",
    durationMs: 0,
    actions: [
      action("equation", t2.place(700), 700, { x: 10, y: 15, text: "1/4 = 3/12", fontSize: 4, color: "ink" }),
      action("equation", t2.place(700), 700, { x: 10, y: 28, text: "1/6 = 2/12", fontSize: 4, color: "ink" }),
      ...fractionBar(10, 42, 48, 9, 12, 3, t2),
    ],
  };
  lcd.durationMs = t2.cursor();

  const t3 = timeline();
  const add: LessonSection = {
    id: uid(),
    title: "Add the Numerators",
    narration: "Now that the denominators match, we add the numerators: 3/12 plus 2/12 equals 5/12.",
    durationMs: 0,
    actions: [action("equation", t3.place(900), 900, { x: 10, y: 15, text: "3/12 + 2/12 = 5/12", fontSize: 4.2, color: "green" }), ...fractionBar(10, 32, 48, 9, 12, 5, t3)],
    knowledgeCheck: {
      id: uid(),
      type: "fill",
      prompt: "1/4 + 1/6 = _____",
      answer: "5/12",
      explanation: "Convert to twelfths: 3/12 + 2/12 = 5/12.",
      subjectId: "math",
      topic: "Adding fractions",
      difficulty: 2,
    },
  };
  add.durationMs = t3.cursor();

  return {
    topic: "Adding fractions",
    subjectId: "math",
    source: "builtin",
    difficulty: 2,
    sections: [problem, lcd, add],
    takeaways: ["You can only add fractions directly once the denominators match.", "Find the least common denominator first, then convert each fraction.", "1/4 + 1/6 = 5/12."],
  };
}

function photosynthesisLesson(): NewLesson {
  const leaf = [{ x: 30, y: 45 }, { x: 25, y: 25 }, { x: 45, y: 10 }, { x: 65, y: 25 }, { x: 60, y: 45 }, { x: 45, y: 50 }];
  const t1 = timeline();
  const inputs: LessonSection = {
    id: uid(),
    title: "Inputs",
    narration: "Plants take in carbon dioxide from the air through tiny pores called stomata, and water through their roots. Sunlight provides the energy.",
    durationMs: 0,
    actions: [
      action("polygon", t1.place(1400), 1400, { points: leaf, color: "green" }),
      action("circle", t1.place(500), 500, { x: 45, y: 8, r: 5, color: "gold", fill: true }),
      action("arrow", t1.place(500), 500, { x: 20, y: 20, x2: 27, y2: 28, color: "ink" }),
      action("label", t1.place(300), 300, { x: 8, y: 16, text: "CO₂", fontSize: 3.4, color: "ink" }),
      action("arrow", t1.place(500), 500, { x: 45, y: 65, x2: 45, y2: 50, color: "accent" }),
      action("label", t1.place(300), 300, { x: 40, y: 67, text: "H₂O (roots)", fontSize: 3.2, color: "accent" }),
    ],
    vocabulary: [{ term: "Stomata", def: "Tiny pores on a leaf's surface that let gases pass in and out." }],
  };
  inputs.durationMs = t1.cursor();

  const t2 = timeline();
  const inside: LessonSection = {
    id: uid(),
    title: "Inside the Chloroplast",
    narration: "Inside the leaf's cells, chloroplasts use the pigment chlorophyll to capture sunlight and convert carbon dioxide and water into glucose, a sugar the plant uses for energy.",
    durationMs: 0,
    actions: [
      action("polygon", t2.place(800), 800, { points: leaf, color: "green" }),
      action("circle", t2.place(700), 700, { x: 45, y: 32, r: 9, color: "green", fill: true }),
      action("label", t2.place(350), 350, { x: 36, y: 44, text: "Chloroplast", fontSize: 2.8, color: "ink" }),
      action("equation", t2.place(900), 900, { x: 5, y: 60, text: "CO₂ + H₂O + light → glucose + O₂", fontSize: 3.2, color: "ink" }),
    ],
  };
  inside.durationMs = t2.cursor();

  const t3 = timeline();
  const outputs: LessonSection = {
    id: uid(),
    title: "Outputs",
    narration: "The process releases oxygen as a byproduct — the same oxygen we breathe — while the plant stores energy as glucose.",
    durationMs: 0,
    actions: [
      action("polygon", t3.place(700), 700, { points: leaf, color: "green" }),
      action("arrow", t3.place(500), 500, { x: 65, y: 25, x2: 72, y2: 15, color: "accent" }),
      action("label", t3.place(300), 300, { x: 73, y: 13, text: "O₂", fontSize: 3.4, color: "accent" }),
      action("label", t3.place(300), 300, { x: 36, y: 33, text: "Glucose\nstored", fontSize: 2.6, color: "gold" }),
    ],
    knowledgeCheck: {
      id: uid(),
      type: "mcq",
      prompt: "What gas is released as a byproduct of photosynthesis?",
      choices: ["Carbon dioxide", "Oxygen", "Nitrogen", "Hydrogen"],
      answer: "Oxygen",
      explanation: "Splitting water to supply electrons for the reaction releases O₂ as a byproduct.",
      subjectId: "biology",
      topic: "Photosynthesis",
      difficulty: 2,
    },
  };
  outputs.durationMs = t3.cursor();

  return {
    topic: "Photosynthesis",
    subjectId: "biology",
    source: "builtin",
    difficulty: 2,
    sections: [inputs, inside, outputs],
    takeaways: [
      "Photosynthesis converts CO₂ + water + light into glucose + oxygen.",
      "It happens in chloroplasts, using the pigment chlorophyll.",
      "This is a simplified model — the real process (light-dependent reactions + Calvin cycle) has many more steps.",
    ],
  };
}

function circuitLesson(): NewLesson {
  const loop = [{ x: 20, y: 15 }, { x: 70, y: 15 }, { x: 70, y: 50 }, { x: 20, y: 50 }];
  const t1 = timeline();
  const setup: LessonSection = {
    id: uid(),
    title: "The Loop",
    narration: "A simple circuit needs a closed loop: a power source, wires, and a load like a light bulb.",
    durationMs: 0,
    actions: [
      action("polygon", t1.place(1400), 1400, { points: loop, color: "ink" }),
      action("line", t1.place(300), 300, { x: 18, y: 28, x2: 18, y2: 37, color: "accent" }),
      action("label", t1.place(300), 300, { x: 6, y: 30, text: "Battery", fontSize: 2.8, color: "accent" }),
      action("circle", t1.place(600), 600, { x: 70, y: 32, r: 7, color: "amber" }),
      action("label", t1.place(300), 300, { x: 75, y: 30, text: "Bulb", fontSize: 2.8, color: "amber" }),
    ],
    vocabulary: [{ term: "Closed loop", def: "An unbroken circular path current can flow through, from source back to source." }],
  };
  setup.durationMs = t1.cursor();

  const t2 = timeline();
  const flow: LessonSection = {
    id: uid(),
    title: "Current Flow",
    narration: "Conventional current flows from the positive terminal of the battery, through the circuit, and back to the negative terminal.",
    durationMs: 0,
    actions: [
      action("polygon", t2.place(500), 500, { points: loop, color: "ink" }),
      action("arrow", t2.place(400), 400, { x: 20, y: 15, x2: 70, y2: 15, color: "green" }),
      action("arrow", t2.place(400), 400, { x: 70, y: 15, x2: 70, y2: 50, color: "green" }),
      action("arrow", t2.place(400), 400, { x: 70, y: 50, x2: 20, y2: 50, color: "green" }),
      action("arrow", t2.place(400), 400, { x: 20, y: 50, x2: 20, y2: 15, color: "green" }),
    ],
  };
  flow.durationMs = t2.cursor();

  const t3 = timeline();
  const ohm: LessonSection = {
    id: uid(),
    title: "Ohm's Law",
    narration: "The relationship between voltage, current and resistance is given by Ohm's law: V equals I times R.",
    durationMs: 0,
    actions: [action("equation", t3.place(900), 900, { x: 25, y: 25, text: "V = I × R", fontSize: 6, color: "accent" })],
    knowledgeCheck: {
      id: uid(),
      type: "mcq",
      prompt: "In Ohm's law (V = I × R), what does R stand for?",
      choices: ["Rate", "Resistance", "Ratio", "Reactance"],
      answer: "Resistance",
      explanation: "Ohm's law: Voltage = Current × Resistance.",
      subjectId: "physics",
      topic: "Circuits",
      difficulty: 2,
    },
  };
  ohm.durationMs = t3.cursor();

  return {
    topic: "Simple electrical circuits",
    subjectId: "physics",
    source: "builtin",
    difficulty: 2,
    sections: [setup, flow, ohm],
    takeaways: ["A circuit needs a closed loop to conduct current.", "Conventional current flows from + to − through the external circuit.", "Ohm's Law: V = I × R."],
  };
}

const FLAGSHIP: { match: RegExp; build: () => NewLesson }[] = [
  { match: /pythagor/i, build: pythagoreanLesson },
  { match: /fraction/i, build: fractionsLesson },
  { match: /photosynthes/i, build: photosynthesisLesson },
  { match: /circuit|ohm/i, build: circuitLesson },
];

/* ============================== math-derivation lesson (any topic) ============================== */

function mathDerivationLesson(topic: string, subjectId: string | null): NewLesson | null {
  const result = detectAndSolve(topic);
  if (result.kind === "unsupported") return null;
  const sections: LessonSection[] = result.steps.map((step, i) => {
    const t = timeline();
    const sec: LessonSection = {
      id: uid(),
      title: `Step ${i + 1}`,
      narration: step.text,
      durationMs: 0,
      actions: [
        ...(i === 0 ? [] : [action("equation", t.place(0), 0, { x: 8, y: 12, text: result.input, fontSize: 3, color: "ink" })]),
        action("equation", t.place(900), 900, { x: 8, y: 30, text: step.math, fontSize: 5, color: "accent" }),
      ],
    };
    sec.durationMs = Math.max(wordsToMs(step.text), t.cursor());
    return sec;
  });
  const last = sections[sections.length - 1];
  last.knowledgeCheck = {
    id: uid(),
    type: "short",
    prompt: `What's the final answer to ${result.input}?`,
    answer: result.answer.replace(/^x = /, ""),
    explanation: `Working through it step by step gives ${result.answer}.`,
    subjectId,
    topic,
    difficulty: 2,
  };
  return {
    topic,
    subjectId,
    source: "math",
    difficulty: 2,
    sections,
    takeaways: [`${result.input} → ${result.answer}`, "Every step above follows directly from real algebra — nothing here was guessed."],
  };
}

/* ============================== notes-derived lesson (any topic, with a real source) ============================== */

function notesLesson(topic: string, subjectId: string | null, context: string): NewLesson | null {
  if (context.trim().length < 60) return null;
  const overview = summarize(context, 3);
  const terms = keyTerms(context, 5);
  const defs = definitionSentences(context).slice(0, 4);

  const t1 = timeline();
  const overviewSection: LessonSection = {
    id: uid(),
    title: "Overview",
    narration: overview,
    durationMs: 0,
    actions: [action("text", t1.place(wordsToMs(overview)), wordsToMs(overview), { x: 6, y: 10, text: wrapText(overview, 46), fontSize: 3.2, color: "ink" })],
  };
  overviewSection.durationMs = t1.cursor();

  const t2 = timeline();
  const conceptsSection: LessonSection = {
    id: uid(),
    title: "Key Concepts",
    narration: `The key ideas here are: ${terms.join(", ")}.`,
    durationMs: 0,
    actions: terms.map((term, i) => action("label", t2.place(500), 500, { x: 8, y: 12 + i * 10, text: `• ${term}`, fontSize: 3.6, color: i === 0 ? "accent" : "ink" })),
  };
  conceptsSection.durationMs = t2.cursor();

  const sections = [overviewSection, conceptsSection];

  if (defs.length > 0) {
    const t3 = timeline();
    const termsSection: LessonSection = {
      id: uid(),
      title: "Important Terms",
      narration: defs.map((d) => `${d.term}: ${d.def}.`).join(" "),
      durationMs: 0,
      actions: defs.flatMap((d, i) => [
        action("label", t3.place(400), 400, { x: 6, y: 10 + i * 13, text: d.term, fontSize: 3.6, color: "accent" }),
        action("text", t3.place(wordsToMs(d.def, 1200)), wordsToMs(d.def, 1200), { x: 6, y: 15 + i * 13, text: wrapText(d.def, 50), fontSize: 2.8, color: "ink" }),
      ]),
      vocabulary: defs,
    };
    termsSection.durationMs = t3.cursor();
    sections.push(termsSection);
  }

  return {
    topic,
    subjectId,
    source: "notes",
    difficulty: 2,
    sections,
    takeaways: terms.slice(0, 3).map((t) => t.charAt(0).toUpperCase() + t.slice(1)),
  };
}

export function wrapText(text: string, charsPerLine: number): string {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > charsPerLine) {
      lines.push(line.trim());
      line = w;
    } else {
      line = `${line} ${w}`.trim();
    }
  }
  if (line) lines.push(line);
  return lines.join("\n");
}

/* ============================== dispatcher ============================== */

export function buildOfflineLesson(input: { topic: string; subjectId: string | null; context?: string }): NewLesson | null {
  const flagship = FLAGSHIP.find((f) => f.match.test(input.topic));
  if (flagship) return flagship.build();
  const math = mathDerivationLesson(input.topic, input.subjectId);
  if (math) return math;
  if (input.context) {
    const notes = notesLesson(input.topic, input.subjectId, input.context);
    if (notes) return notes;
  }
  return null;
}

export type { NewLesson };
