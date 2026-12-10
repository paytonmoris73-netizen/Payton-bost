import assert from "node:assert";
import { forecastTopics, buildRevisionSchedule } from "../src/predictor";
import { DAY_MS } from "../src/lib";
import type { TopicMastery } from "../src/types";

const now = Date.now();

const masteries: TopicMastery[] = [
  { subjectId: "math", topic: "Fresh and strong", correct: 9, total: 10, lastPracticed: now - 1 * DAY_MS },
  { subjectId: "math", topic: "Long overdue", correct: 2, total: 5, lastPracticed: now - 60 * DAY_MS },
  { subjectId: "biology", topic: "Barely practiced", correct: 1, total: 1, lastPracticed: now - 5 * DAY_MS },
];

const forecasts = forecastTopics(masteries, now);

const fresh = forecasts.find((f) => f.topic === "Fresh and strong")!;
assert.strictEqual(fresh.riskLabel, "holding well", "a topic practiced yesterday with high accuracy is holding well");
assert.ok(fresh.daysUntilReviewDue > 0, "fresh topic has positive days until review");

const overdue = forecasts.find((f) => f.topic === "Long overdue")!;
assert.strictEqual(overdue.riskLabel, "overdue", "a topic unpracticed for 60 days is overdue");
assert.ok(overdue.daysUntilReviewDue < 0, "overdue topic has negative days-until-due");

const sparse = forecasts.find((f) => f.topic === "Barely practiced")!;
assert.strictEqual(sparse.riskLabel, "not enough data", "a single attempt is not enough to forecast from");

// Sorted soonest-due (most overdue) first.
assert.strictEqual(forecasts[0].topic, "Long overdue", "forecasts are sorted most-urgent first");

const schedule = buildRevisionSchedule(forecasts, 14, 3, now);
assert.ok(schedule.length > 0, "builds at least one revision day when something is overdue or due soon");
assert.ok(schedule[0].topics.some((t) => t.topic === "Long overdue"), "the overdue topic lands on the schedule");
assert.ok(
  schedule.every((d) => d.topics.length <= 3),
  "never schedules more than maxPerDay topics on a single day",
);
assert.ok(
  schedule.every((d) => !d.topics.some((t) => t.riskLabel === "holding well" || t.riskLabel === "not enough data")),
  "never schedules topics that are holding well or have too little data",
);

console.log("predictor tests passed");
