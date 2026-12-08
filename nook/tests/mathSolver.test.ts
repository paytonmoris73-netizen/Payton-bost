import assert from "node:assert";
import { evaluateArithmetic, solveLinear, solveQuadratic, detectAndSolve } from "../src/mathSolver";

assert.strictEqual(evaluateArithmetic("2 + 3 * 4"), 14, "order of operations");
assert.strictEqual(evaluateArithmetic("(2 + 3) * 4"), 20, "parentheses");
assert.strictEqual(evaluateArithmetic("2^3 + 1"), 9, "exponent");
assert.strictEqual(evaluateArithmetic("10 / 4"), 2.5, "division");
assert.strictEqual(evaluateArithmetic("not math"), null, "rejects non-math");

const linear = solveLinear("2x + 4 = 12");
assert.ok(linear);
assert.strictEqual(linear!.answer, "x = 4", "solves 2x + 4 = 12");

const linear2 = solveLinear("3x - 2 = 2x + 5");
assert.ok(linear2);
assert.strictEqual(linear2!.answer, "x = 7", "solves variables on both sides");

const quad = solveQuadratic("x^2 - 5x + 6 = 0");
assert.ok(quad);
assert.ok(quad!.answer.includes("3") && quad!.answer.includes("2"), "quadratic roots 2 and 3");

const noReal = solveQuadratic("x^2 + 1 = 0");
assert.ok(noReal);
assert.strictEqual(noReal!.answer, "No real solutions");

const unsupported = detectAndSolve("explain the causes of World War I");
assert.strictEqual(unsupported.kind, "unsupported", "non-math text is reported unsupported, not guessed");

const arithmeticDetected = detectAndSolve("5 + 7");
assert.strictEqual(arithmeticDetected.kind, "arithmetic");
assert.strictEqual((arithmeticDetected as any).answer, "12");

console.log("mathSolver.test.ts passed");
