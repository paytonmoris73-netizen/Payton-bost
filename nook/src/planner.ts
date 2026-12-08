/** Study planning: today's plan, exam-mode schedules, and missed-day rescheduling. Pure, testable. */
import { DAY_MS, daysBetween, startOfDay } from "./lib";
import type { Assignment, ExamPlan, Flashcard } from "./types";
import { isDue } from "./srs";

export interface PlanItem {
  id: string;
  label: string;
  minutes: number;
  kind: "assignment" | "review" | "weak-topic" | "exam";
}

/**
 * Builds today's plan from real state: assignments due soon (nearest first),
 * due flashcards grouped into one review block, and the single weakest topic
 * (lowest accuracy with enough attempts to mean something).
 */
export function buildDailyPlan(args: {
  assignments: Assignment[];
  dueCards: Flashcard[];
  weakest: { subject: string; topic: string } | null;
  now?: number;
}): PlanItem[] {
  const now = args.now ?? Date.now();
  const items: PlanItem[] = [];
  const upcoming = args.assignments
    .filter((a) => a.completion < 100 && a.dueAt - now < 4 * DAY_MS)
    .sort((a, b) => a.dueAt - b.dueAt)
    .slice(0, 3);
  for (const a of upcoming) {
    items.push({ id: a.id, label: `Work on "${a.title}"`, minutes: Math.max(10, Math.round(a.estimatedMinutes * (1 - a.completion / 100))), kind: "assignment" });
  }
  if (args.dueCards.length > 0) {
    items.push({ id: "review", label: `Review ${args.dueCards.length} flashcard${args.dueCards.length === 1 ? "" : "s"}`, minutes: Math.min(30, Math.max(5, args.dueCards.length * 1)), kind: "review" });
  }
  if (args.weakest) {
    items.push({ id: "weak", label: `Strengthen ${args.weakest.topic} (${args.weakest.subject})`, minutes: 15, kind: "weak-topic" });
  }
  return items;
}

export function dueFlashcards(cards: Flashcard[], now: number = Date.now()): Flashcard[] {
  return cards.filter((c) => isDue(c, now));
}

/** Spreads exam topics evenly across the days remaining, ending with a mixed-review day. */
export function buildExamPlan(topics: string[], examDate: number, now: number = Date.now()): ExamPlan["days"] {
  const days = Math.max(1, daysBetween(now, examDate));
  const list = topics.filter(Boolean);
  if (list.length === 0) return [];
  const plan: ExamPlan["days"] = [];
  const studyDays = Math.max(1, days - 1); // reserve the last day for mixed review
  for (let d = 0; d < studyDays; d++) {
    const topic = list[d % list.length];
    plan.push({ date: startOfDay(now) + d * DAY_MS, topic, done: false });
  }
  if (days > 1) plan.push({ date: startOfDay(now) + (days - 1) * DAY_MS, topic: "Mixed practice & review", done: false });
  return plan;
}

/**
 * If a day's plan was missed, redistribute its undone items across the
 * remaining days (today onward) instead of just losing them — "No worries,
 * let's adjust your plan," never a punishment.
 */
export function rescheduleMissed(plan: ExamPlan["days"], now: number = Date.now()): ExamPlan["days"] {
  const today = startOfDay(now);
  const missed = plan.filter((d) => d.date < today && !d.done);
  const future = plan.filter((d) => d.date >= today);
  if (missed.length === 0 || future.length === 0) return plan;

  const merged = [...future];
  missed.forEach((m, idx) => {
    const slot = merged[idx % merged.length];
    if (!slot.topic.includes(m.topic)) slot.topic = `${slot.topic} + ${m.topic} (rescheduled)`;
  });
  return [...plan.filter((d) => d.date < today && d.done), ...merged];
}
