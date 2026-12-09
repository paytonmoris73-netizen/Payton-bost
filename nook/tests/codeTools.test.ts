import assert from "node:assert";
import { checkCodeBalance, checkCommonMistakes, extractCodeBlock } from "../src/codeTools";

assert.deepStrictEqual(checkCodeBalance("function add(a, b) { return a + b; }"), [], "balanced code has no issues");

const unclosed = checkCodeBalance("function add(a, b) { return a + b;");
assert.ok(unclosed.length > 0, "flags an unclosed brace");
assert.ok(unclosed[0].note.includes("{"), "names the unclosed character");

const mismatched = checkCodeBalance("const arr = [1, 2, 3);");
assert.ok(mismatched.length > 0, "flags a mismatched bracket/paren pair");

const unterminatedString = checkCodeBalance('const s = "hello;');
assert.ok(unterminatedString.some((i) => i.note.includes("unterminated")), "flags an unterminated string");

// A closing bracket inside a string literal must not be mistaken for real code.
assert.deepStrictEqual(checkCodeBalance('const s = "a) b]";'), [], "ignores brackets inside string literals");

const missingColon = checkCommonMistakes("def add(a, b)\n    return a + b");
assert.ok(missingColon.some((i) => i.note.includes("colon")), "flags a Python def missing its trailing colon");

const noneEquality = checkCommonMistakes("def check(x):\n    if x == None:\n        pass");
assert.ok(noneEquality.some((i) => i.note.includes("is")), "flags == None instead of is None");

assert.deepStrictEqual(checkCommonMistakes("def add(a, b):\n    return a + b"), [], "valid python has no common-mistake flags");

const block = extractCodeBlock("Here's my code:\n```python\nprint('hi')\n```\nwhy doesn't it work?");
assert.ok(block);
assert.strictEqual(block!.lang, "python");
assert.ok(block!.code.includes("print"));

assert.strictEqual(extractCodeBlock("no code block here"), null, "returns null when there's no fenced block");

console.log("codeTools.test.ts passed");
