import assert from "node:assert";
import { scheduleNext, newCardState, applyGrade, isDue, dueLabel } from "../src/srs";
import type { Flashcard } from "../src/types";

// A fresh card graded "good" repeatedly should have a growing interval.
let state = { interval: 0, ease: 2.5, reps: 0 };
state = scheduleNext(state, "good");
assert.strictEqual(state.interval, 1, "first good review schedules 1 day");
state = scheduleNext(state, "good");
assert.strictEqual(state.interval, 3, "second good review schedules 3 days");
const third = scheduleNext(state, "good");
assert.ok(third.interval > state.interval, "interval keeps growing on repeated good reviews");

// "again" resets the streak and ease never drops below 1.3.
const forgotten = scheduleNext({ interval: 20, ease: 1.35, reps: 5 }, "again");
assert.strictEqual(forgotten.interval, 1, "forgetting resets interval to 1 day");
assert.strictEqual(forgotten.reps, 0, "forgetting resets reps");
assert.ok(forgotten.ease >= 1.3, "ease factor floors at 1.3");

// applyGrade updates dueAt and lastResult on a Flashcard.
const card: Flashcard = { id: "c1", deckId: "d1", front: "Q", back: "A", createdAt: 0, ...newCardState() };
const now = Date.now();
const graded = applyGrade(card, "easy", now);
assert.ok(graded.dueAt > now, "due date moves into the future after a review");
assert.strictEqual(graded.lastResult, "easy");
assert.ok(isDue(card, now), "a brand-new card is due immediately");
assert.ok(!isDue(graded, now), "a just-reviewed card is not due immediately");
assert.ok(dueLabel(graded, now).length > 0, "dueLabel always returns a string");

console.log("srs.test.ts passed");
