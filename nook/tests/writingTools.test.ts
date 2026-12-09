import assert from "node:assert";
import { checkWriting, buildOutline } from "../src/writingTools";

const PASSIVE = "The report was finished by the team. It was reviewed by the manager quickly.";
const issuesPassive = checkWriting(PASSIVE);
assert.ok(issuesPassive.some((i) => i.type === "passive"), "detects passive voice");

const LONG = "This is a sentence that contains " + Array.from({ length: 30 }, (_, i) => `word${i}`).join(" ") + " today.";
const issuesLong = checkWriting(LONG);
assert.ok(issuesLong.some((i) => i.type === "long-sentence"), "flags an overlong sentence");

const WEAK = "This thing is really just very basically a stuff problem.";
const issuesWeak = checkWriting(WEAK);
assert.ok(issuesWeak.some((i) => i.type === "weak-word"), "flags vague filler words");

const REPEATED = "Mitosis happens in cells. Mitosis divides cells. Mitosis is important for cells. Mitosis repeats in cells.";
const issuesRepeated = checkWriting(REPEATED);
assert.ok(issuesRepeated.some((i) => i.type === "repeated-word"), "flags a word repeated many times");

const CLEAN = "The cat sat on the mat. It looked outside and waited for the sun to rise.";
assert.deepStrictEqual(checkWriting(CLEAN), [], "clean text produces no issues");

const outline = buildOutline("Photosynthesis", "Photosynthesis is how plants convert sunlight into energy using chlorophyll in chloroplasts.");
assert.ok(outline.includes("# Photosynthesis"), "outline includes the title");
assert.ok(outline.toLowerCase().includes("introduction"), "outline includes an introduction section");
assert.ok(outline.toLowerCase().includes("conclusion"), "outline includes a conclusion section");

// No text at all still produces a usable generic scaffold, never a crash.
const emptyOutline = buildOutline("My Essay", "");
assert.ok(emptyOutline.includes("# My Essay"));
assert.ok(emptyOutline.split("\n").length >= 5);

console.log("writingTools.test.ts passed");
