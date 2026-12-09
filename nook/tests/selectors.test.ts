import assert from "node:assert";
import { detectMistakePatterns } from "../src/selectors";
import type { Mistake } from "../src/types";

const now = Date.now();
function mistake(topic: string, resolved = false): Mistake {
  return { id: `${topic}-${Math.random()}`, subjectId: "math", topic, description: `Missed a ${topic} question`, createdAt: now, resolved, reviewCount: 0 };
}

const mistakes: Mistake[] = [mistake("Fractions"), mistake("Fractions"), mistake("Fractions"), mistake("Geometry"), mistake("Algebra", true), mistake("Algebra", true)];

const patterns = detectMistakePatterns(mistakes);
assert.ok(patterns.some((p) => p.topic === "Fractions" && p.count === 3), "clusters repeated unresolved mistakes on the same topic");
assert.ok(!patterns.some((p) => p.topic === "Geometry"), "a single mistake isn't a pattern");
assert.ok(!patterns.some((p) => p.topic === "Algebra"), "resolved mistakes are excluded from patterns");
assert.deepStrictEqual(detectMistakePatterns([]), [], "no mistakes means no patterns");

console.log("selectors.test.ts passed");
