import assert from "node:assert";
import { buildStudyPack, serializeStudyPack, parseStudyPack, encodePackCode, decodePackCode } from "../src/studyPacks";
import type { Note, Deck, Flashcard, QuizQuestion } from "../src/types";

const notes: Note[] = [{ id: "n1", title: "Cell Biology", subjectId: "biology", body: "The cell is the basic unit of life.", createdAt: 1, updatedAt: 1 }];
const decks: Deck[] = [{ id: "d1", name: "Cell terms", subjectId: "biology", createdAt: 1 }];
const flashcards: Flashcard[] = [
  { id: "f1", deckId: "d1", front: "Mitochondria", back: "Produces ATP", subjectId: "biology", createdAt: 1, interval: 0, ease: 2.5, dueAt: 1, reps: 0 } as Flashcard,
];
const quizQuestions: QuizQuestion[] = [
  { id: "q1", type: "mcq", prompt: "What is the powerhouse of the cell?", choices: ["Nucleus", "Mitochondria"], answer: "Mitochondria", explanation: "ATP production.", subjectId: "biology", topic: "Cell structure", difficulty: 1 },
];

const pack = buildStudyPack("Cell Biology pack", notes, decks, flashcards, quizQuestions);
assert.strictEqual(pack.app, "nook-pack");
assert.strictEqual(pack.title, "Cell Biology pack");

// Round-trips through JSON file format.
const json = serializeStudyPack(pack);
const parsed = parseStudyPack(json);
assert.ok(parsed.ok, "a freshly serialized pack parses back successfully");
assert.strictEqual(parsed.pack!.data.notes[0].title, "Cell Biology");
assert.strictEqual(parsed.pack!.data.flashcards[0].front, "Mitochondria");

// Round-trips through the compact share code too.
const code = encodePackCode(pack);
assert.ok(code.length > 0);
assert.ok(!code.includes("+") && !code.includes("/") && !code.includes("="), "share code is base64url, not raw base64");
const decoded = decodePackCode(code);
assert.ok(decoded.ok, "a freshly encoded share code decodes back successfully");
assert.strictEqual(decoded.pack!.data.quizQuestions[0].prompt, "What is the powerhouse of the cell?");

// A pack with unicode/emoji in it survives the round trip (this is the classic btoa trap).
const unicodeNotes: Note[] = [{ id: "n2", title: "Émile's Café 🍰", subjectId: null, body: "Some accented text: café, naïve, 日本語.", createdAt: 1, updatedAt: 1 }];
const unicodePack = buildStudyPack("Unicode pack", unicodeNotes, [], [], []);
const unicodeCode = encodePackCode(unicodePack);
const unicodeDecoded = decodePackCode(unicodeCode);
assert.ok(unicodeDecoded.ok);
assert.strictEqual(unicodeDecoded.pack!.data.notes[0].title, "Émile's Café 🍰");

// Garbage input is rejected, not silently accepted.
assert.strictEqual(parseStudyPack("not json").ok, false, "invalid JSON is rejected");
assert.strictEqual(parseStudyPack(JSON.stringify({ app: "other-app", data: {} })).ok, false, "a pack from a different app is rejected");
assert.strictEqual(parseStudyPack(JSON.stringify({ app: "nook-pack", data: { notes: [], decks: [], flashcards: [], quizQuestions: [] } })).ok, false, "an empty pack is rejected");
assert.strictEqual(decodePackCode("not-a-valid-code!!!").ok, false, "a corrupted share code is rejected");

console.log("studyPacks.test.ts passed");
