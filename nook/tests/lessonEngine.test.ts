import assert from "node:assert";
import { buildOfflineLesson } from "../src/lessonEngine";

const FLAGSHIP_TOPICS = ["Pythagorean theorem", "Adding fractions", "Photosynthesis", "Simple electrical circuits"];

for (const topic of FLAGSHIP_TOPICS) {
  const lesson = buildOfflineLesson({ topic, subjectId: null });
  assert.ok(lesson, `flagship lesson builds for "${topic}"`);
  assert.strictEqual(lesson!.source, "builtin", `"${topic}" is tagged builtin`);
  assert.ok(lesson!.sections.length >= 2, `"${topic}" has multiple sections`);
  assert.ok(lesson!.takeaways.length > 0, `"${topic}" has takeaways`);

  let sawKnowledgeCheck = false;
  for (const section of lesson!.sections) {
    assert.ok(section.actions.length > 0, `every section in "${topic}" has at least one draw action`);
    assert.ok(section.durationMs > 0, `every section in "${topic}" has a positive duration`);
    assert.ok(section.narration.length > 0, `every section in "${topic}" has narration`);
    for (const action of section.actions) {
      assert.ok(action.at >= 0, "action.at is never negative");
      assert.ok(action.duration >= 0, "action.duration is never negative");
      assert.ok(action.id.length > 0, "every action has an id");
    }
    if (section.knowledgeCheck) {
      sawKnowledgeCheck = true;
      assert.ok(section.knowledgeCheck.answer.length > 0, `"${topic}" knowledge check has an answer`);
      assert.ok(section.knowledgeCheck.explanation.length > 0, `"${topic}" knowledge check has an explanation`);
    }
  }
  assert.ok(sawKnowledgeCheck, `"${topic}" has a knowledge check on at least one section`);
}

// Flagship matching is case-insensitive and substring-based.
assert.ok(buildOfflineLesson({ topic: "tell me about the PYTHAGOREAN theorem please", subjectId: null }), "flagship match is case-insensitive");

// Math-derivation lesson: built from mathSolver's real steps, not guessed.
const mathLesson = buildOfflineLesson({ topic: "2x + 3 = 11", subjectId: "math" });
assert.ok(mathLesson, "builds a lesson for a solvable equation");
assert.strictEqual(mathLesson!.source, "math");
assert.ok(mathLesson!.sections.length > 0, "math lesson has at least one step section");
const lastMathSection = mathLesson!.sections[mathLesson!.sections.length - 1];
assert.ok(lastMathSection.knowledgeCheck, "math lesson ends with a knowledge check");
assert.strictEqual(lastMathSection.knowledgeCheck!.answer, "4", "the real solved answer for 2x + 3 = 11 is x = 4");
assert.ok(
  mathLesson!.takeaways.some((t) => t.includes("2x + 3 = 11")),
  "takeaways reference the real input equation",
);

// A second, distinct equation produces a distinct, correct answer — confirms this isn't hardcoded.
const mathLesson2 = buildOfflineLesson({ topic: "5x - 10 = 0", subjectId: "math" });
assert.ok(mathLesson2);
const lastSection2 = mathLesson2!.sections[mathLesson2!.sections.length - 1];
assert.strictEqual(lastSection2.knowledgeCheck!.answer, "2", "5x - 10 = 0 solves to x = 2");

// Notes-derived lesson: only builds with enough real source text, and only uses that text.
const SOURCE_TEXT =
  "The French Revolution began in 1789 and reshaped French society. The monarchy is a system where power is held by a king or queen. " +
  "The Estates-General was a legislative assembly representing the clergy, nobility and commoners. Rising bread prices and government debt " +
  "pushed the country toward crisis, leading to the storming of the Bastille and the eventual fall of the monarchy.";

const noNotesLesson = buildOfflineLesson({ topic: "The French Revolution", subjectId: "history", context: "too short" });
assert.strictEqual(noNotesLesson, null, "refuses to build a notes lesson from too little source text");

const notesLesson = buildOfflineLesson({ topic: "The French Revolution", subjectId: "history", context: SOURCE_TEXT });
assert.ok(notesLesson, "builds a lesson once real source text is provided");
assert.strictEqual(notesLesson!.source, "notes");
assert.ok(notesLesson!.sections.length >= 2, "notes lesson has an overview and a concepts section");
assert.ok(notesLesson!.takeaways.length > 0, "notes lesson has takeaways drawn from the source");

// Dispatcher honestly declines rather than fabricating when nothing applies.
const declined = buildOfflineLesson({ topic: "the geopolitical history of a fictional country", subjectId: null });
assert.strictEqual(declined, null, "returns null for a bare topic with no flagship match, no solvable math, and no source text");

console.log("lessonEngine tests passed");
