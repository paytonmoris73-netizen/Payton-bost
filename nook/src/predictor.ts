/**
 * Future Knowledge Predictor — a real, fully explainable heuristic over your
 * own practice history (accuracy + repetitions + recency), not a model and
 * not a guarantee. It estimates how long a topic's practice tends to "hold"
 * before it's worth reviewing again, the same spaced-repetition idea srs.ts
 * already uses for flashcards, applied to quiz topics. Every number here is
 * derived from data you actually produced; nothing is predicted about facts
 * themselves, only about your own retention of topics you've practiced.
 */
import { DAY_MS, pct, startOfDay } from "./lib";
import type { TopicMastery } from "./types";

export type RiskLabel = "overdue" | "due soon" | "holding well" | "not enough data";

export interface TopicForecast {
  subjectId: string;
  topic: string;
  daysSincePracticed: number;
  accuracyPct: number;
  totalAttempts: number;
  /** How many days we estimate this topic's practice holds before review is worth it, given real accuracy and repetitions. */
  estimatedRetentionDays: number;
  /** Negative means overdue by that many days. */
  daysUntilReviewDue: number;
  riskLabel: RiskLabel;
}

export function forecastTopics(masteries: TopicMastery[], now = Date.now()): TopicForecast[] {
  return masteries
    .map((m): TopicForecast => {
      const daysSince = Math.max(0, Math.round((now - m.lastPracticed) / DAY_MS));
      if (m.total < 2) {
        return { subjectId: m.subjectId, topic: m.topic, daysSincePracticed: daysSince, accuracyPct: m.total > 0 ? pct(m.correct, m.total) : 0, totalAttempts: m.total, estimatedRetentionDays: 0, daysUntilReviewDue: 0, riskLabel: "not enough data" };
      }
      const accuracy = pct(m.correct, m.total);
      // More reps and higher accuracy extend how long the practice holds — same intuition as SM-2's ease factor, kept simple and explainable here.
      const estimatedRetentionDays = Math.round(3 + (accuracy / 100) * 11 + Math.min(m.total, 10) * 0.8);
      const daysUntilReviewDue = estimatedRetentionDays - daysSince;
      const riskLabel: RiskLabel = daysUntilReviewDue < 0 ? "overdue" : daysUntilReviewDue <= 2 ? "due soon" : "holding well";
      return { subjectId: m.subjectId, topic: m.topic, daysSincePracticed: daysSince, accuracyPct: accuracy, totalAttempts: m.total, estimatedRetentionDays, daysUntilReviewDue, riskLabel };
    })
    .sort((a, b) => a.daysUntilReviewDue - b.daysUntilReviewDue);
}

export interface RevisionDay {
  date: number;
  topics: TopicForecast[];
}

/** Spreads overdue/due-soon topics across the next `daysAhead` days, soonest-due first, a few per day — a suggested pace, not a requirement. */
export function buildRevisionSchedule(forecasts: TopicForecast[], daysAhead = 14, maxPerDay = 3, now = Date.now()): RevisionDay[] {
  const actionable = forecasts.filter((f) => f.riskLabel === "overdue" || f.riskLabel === "due soon");
  const days: RevisionDay[] = Array.from({ length: daysAhead }, (_, i) => ({ date: startOfDay(now) + i * DAY_MS, topics: [] }));
  actionable.forEach((f, i) => {
    const dayIndex = Math.min(days.length - 1, Math.floor(i / maxPerDay));
    days[dayIndex].topics.push(f);
  });
  return days.filter((d) => d.topics.length > 0);
}
