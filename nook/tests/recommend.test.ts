import assert from "node:assert";
import { buildRecommendations } from "../src/recommend";
import { DAY_MS } from "../src/lib";

const now = Date.now();

// Due flashcard surfaces a review recommendation.
const withDueCard = buildRecommendations({
  flashcards: [{ id: "c1", deckId: "d1", front: "Q", back: "A", interval: 1, ease: 2.5, reps: 1, dueAt: now - 1000, createdAt: now }],
  quizResults: [],
  assignments: [],
  examPlans: [],
  sessions: [],
  now,
});
assert.ok(withDueCard.some((r) => r.id === "due-cards"), "flags a due flashcard");

// Weak topic (enough attempts, low accuracy) surfaces a tutor recommendation.
const weakAttempts = Array.from({ length: 4 }, (_, i) => ({
  id: `a${i}`,
  questionId: `q${i}`,
  question: { id: `q${i}`, type: "mcq" as const, prompt: "p", answer: "x", explanation: "e", subjectId: "math", topic: "Fractions", difficulty: 2 as const },
  givenAnswer: i === 0 ? "x" : "wrong",
  correct: i === 0,
  at: now,
}));
const withWeakTopic = buildRecommendations({
  flashcards: [],
  quizResults: [{ id: "r1", subjectId: "math", topic: "Fractions", attempts: weakAttempts, at: now, mode: "practice" }],
  assignments: [],
  examPlans: [],
  sessions: [],
  now,
});
assert.ok(withWeakTopic.some((r) => r.id === "weak-topic" && r.text.includes("Fractions")), "flags a real weak topic by name");

// Exam within 3 days with unfinished plan days surfaces a planner recommendation.
const withExamSoon = buildRecommendations({
  flashcards: [],
  quizResults: [],
  assignments: [],
  examPlans: [{ id: "e1", subjectId: "math", examName: "Midterm", examDate: now + 2 * DAY_MS, topics: ["Algebra"], days: [{ date: now, topic: "Algebra", done: false }], createdAt: now }],
  sessions: [],
  now,
});
assert.ok(withExamSoon.some((r) => r.id === "exam-soon" && r.text.includes("Midterm")), "flags an imminent exam plan with work left");

// Overdue assignment surfaces a planner recommendation.
const withOverdue = buildRecommendations({
  flashcards: [],
  quizResults: [],
  assignments: [{ id: "a1", title: "Essay", subjectId: null, dueAt: now - DAY_MS, estimatedMinutes: 30, completion: 0, notes: "", createdAt: now }],
  examPlans: [],
  sessions: [],
  now,
});
assert.ok(withOverdue.some((r) => r.id === "overdue"), "flags an overdue assignment");

// Nothing noteworthy -> no recommendations, not fabricated ones.
const empty = buildRecommendations({ flashcards: [], quizResults: [], assignments: [], examPlans: [], sessions: [], now });
assert.deepStrictEqual(empty, [], "produces nothing when there's nothing to recommend");

// Caps output at 4.
const everything = buildRecommendations({
  flashcards: [{ id: "c1", deckId: "d1", front: "Q", back: "A", interval: 1, ease: 2.5, reps: 1, dueAt: now - 1000, createdAt: now }],
  quizResults: [{ id: "r1", subjectId: "math", topic: "Fractions", attempts: weakAttempts, at: now, mode: "practice" }],
  assignments: [{ id: "a1", title: "Essay", subjectId: null, dueAt: now - DAY_MS, estimatedMinutes: 30, completion: 0, notes: "", createdAt: now }],
  examPlans: [{ id: "e1", subjectId: "math", examName: "Midterm", examDate: now + 2 * DAY_MS, topics: ["Algebra"], days: [{ date: now, topic: "Algebra", done: false }], createdAt: now }],
  sessions: [{ id: "s1", subjectId: null, topic: "x", minutes: 10, at: now - DAY_MS, kind: "tutor" }],
  now,
});
assert.ok(everything.length <= 4, "caps recommendations at 4");

console.log("recommend.test.ts passed");
