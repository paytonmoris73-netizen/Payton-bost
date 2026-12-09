import assert from "node:assert";
import { summarize, keyTerms, generateFlashcards, generateQuizFromText, buildStudyGuide, buildMindMap, generateMatchingQuestion } from "../src/textTools";

const TEXT =
  "Photosynthesis is the process plants use to convert sunlight into energy. Chlorophyll is the green pigment that absorbs light in plant cells. " +
  "The Calvin cycle is a series of reactions that produce glucose from carbon dioxide. Mitochondria is the organelle that produces ATP through cellular respiration. " +
  "Plants need carbon dioxide, water and sunlight to carry out photosynthesis efficiently every single day without fail.";

const summary = summarize(TEXT, 2);
assert.ok(summary.length > 0 && summary.length < TEXT.length, "summary is shorter than the source");

const terms = keyTerms(TEXT, 5);
assert.ok(terms.length > 0, "extracts at least one key term");
assert.ok(terms.some((t) => ["photosynthesis", "chlorophyll", "mitochondria"].includes(t)), "finds a recognizable term");

const cards = generateFlashcards(TEXT, 10);
assert.ok(cards.length > 0, "generates at least one flashcard");
assert.ok(cards.some((c) => /chlorophyll|photosynthesis|mitochondria|calvin/i.test(c.front)), "flashcard front references a real term from the text");
for (const c of cards) {
  assert.ok(c.front.length > 0 && c.back.length > 0, "every card has a non-empty front and back");
}

const quiz = generateQuizFromText(TEXT, "biology", "Photosynthesis", 5);
assert.ok(quiz.length > 0, "generates at least one quiz question");
for (const q of quiz) {
  assert.ok(q.answer.length > 0, "every question has an answer");
  assert.ok(q.explanation.length > 0, "every question has an explanation");
}

const guide = buildStudyGuide(TEXT, "biology", "Photosynthesis");
assert.ok(guide.overview.length > 0, "study guide has an overview");
assert.ok(guide.concepts.length > 0, "study guide lists concepts");

const map = buildMindMap("Biology", TEXT);
assert.strictEqual(map.label, "Biology");
assert.ok(map.children.length > 0, "mind map has child nodes");

// Short / empty text degrades gracefully instead of throwing.
assert.strictEqual(summarize("", 3), "");
assert.deepStrictEqual(generateFlashcards("", 5), []);

const matching = generateMatchingQuestion(TEXT, "biology", "Photosynthesis", 4);
assert.ok(matching, "builds a matching question when there's enough real definition material");
assert.strictEqual(matching!.type, "matching");
assert.ok(matching!.pairs && matching!.pairs.length >= 3, "has at least 3 real term/definition pairs");
for (const p of matching!.pairs!) {
  assert.ok(p.left.length > 0 && p.right.length > 0, "every pair has a non-empty term and definition");
}
assert.strictEqual(generateMatchingQuestion("Too short.", null, "X"), null, "refuses to fabricate a matching question from thin material");

console.log("textTools.test.ts passed");
