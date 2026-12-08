import assert from "node:assert";
import { buildDailyPlan, dueFlashcards, buildExamPlan, rescheduleMissed } from "../src/planner";
import { newCardState } from "../src/srs";
import type { Assignment, Flashcard } from "../src/types";
import { DAY_MS, startOfDay } from "../src/lib";

const now = Date.now();

const assignments: Assignment[] = [
  { id: "a1", title: "Essay", subjectId: null, dueAt: now + DAY_MS, estimatedMinutes: 60, completion: 0, notes: "", createdAt: now },
  { id: "a2", title: "Done thing", subjectId: null, dueAt: now + DAY_MS, estimatedMinutes: 30, completion: 100, notes: "", createdAt: now },
  { id: "a3", title: "Far off", subjectId: null, dueAt: now + 20 * DAY_MS, estimatedMinutes: 30, completion: 0, notes: "", createdAt: now },
];

const cards: Flashcard[] = [
  { id: "c1", deckId: "d1", front: "Q1", back: "A1", createdAt: now, ...newCardState(), dueAt: now - 1000 },
  { id: "c2", deckId: "d1", front: "Q2", back: "A2", createdAt: now, ...newCardState(), dueAt: now + DAY_MS },
];

const due = dueFlashcards(cards, now);
assert.strictEqual(due.length, 1, "only the overdue card counts as due");

const plan = buildDailyPlan({ assignments, dueCards: due, weakest: { subject: "Math", topic: "Fractions" }, now });
assert.ok(plan.some((p) => p.label.includes("Essay")), "plan includes the soon-due, incomplete assignment");
assert.ok(!plan.some((p) => p.label.includes("Done thing")), "plan excludes completed assignments");
assert.ok(!plan.some((p) => p.label.includes("Far off")), "plan excludes assignments due far in the future");
assert.ok(plan.some((p) => p.kind === "review"), "plan includes a flashcard review block when cards are due");
assert.ok(plan.some((p) => p.kind === "weak-topic" && p.label.includes("Fractions")), "plan includes the weakest topic");

// Exam plan spreads topics across the days remaining and ends with a review day.
const examDate = now + 4 * DAY_MS;
const days = buildExamPlan(["Topic A", "Topic B"], examDate, now);
assert.strictEqual(days.length, 4, "4 days until the exam produces 4 scheduled days");
assert.strictEqual(days[days.length - 1].topic, "Mixed practice & review", "last day is mixed review");
assert.strictEqual(days[0].topic, "Topic A", "first day covers the first topic");

// Rescheduling: a missed day's topic gets folded into a future day instead of vanishing.
const today = startOfDay(now);
const planWithMiss = [
  { date: today - DAY_MS, topic: "Missed topic", done: false },
  { date: today, topic: "Today topic", done: false },
  { date: today + DAY_MS, topic: "Tomorrow topic", done: false },
];
const rescheduled = rescheduleMissed(planWithMiss, now);
const allTopics = rescheduled.map((d) => d.topic).join(" | ");
assert.ok(allTopics.includes("Missed topic"), "the missed topic is not silently dropped");

console.log("planner.test.ts passed");
