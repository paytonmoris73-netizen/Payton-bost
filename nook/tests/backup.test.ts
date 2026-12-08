import assert from "node:assert";
import { buildBackup, serializeBackup, parseBackup } from "../src/backup";

const state = {
  onboarded: true,
  name: "Payton",
  grade: "9th grade",
  mySubjects: ["math"],
  customSubjects: [],
  hardestSubject: "math",
  explanationStyle: "simple",
  teachingPersonality: "step",
  notes: [{ id: "n1", title: "Test note", body: "hello" }],
  flashcards: [],
  decks: [],
  xp: 42,
  subscription: { plan: "free", startedAt: null, renewsAt: null },
  // a field that should NOT make it into the backup
  secretInternal: "should not export",
};

const envelope = buildBackup(state);
assert.strictEqual(envelope.app, "nook");
assert.strictEqual(envelope.data.name, "Payton");
assert.strictEqual((envelope.data as any).secretInternal, undefined, "unlisted keys are never exported");

const json = serializeBackup(state);
const parsed = parseBackup(json);
assert.ok(parsed.ok, "a freshly serialized backup parses back successfully");
assert.strictEqual(parsed.data!.name, "Payton");
assert.deepStrictEqual(parsed.data!.notes, state.notes);

// Garbage input is rejected, not silently accepted.
assert.strictEqual(parseBackup("not json").ok, false, "invalid JSON is rejected");
assert.strictEqual(parseBackup(JSON.stringify({ app: "other-app", data: {} })).ok, false, "a backup from a different app is rejected");
assert.strictEqual(parseBackup(JSON.stringify({ app: "nook", data: {} })).ok, false, "an empty data payload is rejected");

console.log("backup.test.ts passed");
