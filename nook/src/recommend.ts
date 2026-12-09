/**
 * Ranked, explainable study recommendations — derived purely from state the
 * app already tracks (due cards, weak topics, exam countdowns, streak risk,
 * overdue work). No AI call, nothing invented: every line traces to a real
 * number you could recompute yourself from selectors.ts.
 */
import { DAY_MS, startOfDay } from "./lib";
import { dueFlashcards } from "./planner";
import { topicMasteries, weakestTopic } from "./selectors";
import { pct } from "./lib";
import type { Assignment, ExamPlan, Flashcard, QuizResult, StudySession } from "./types";

export interface Recommendation {
  id: string;
  text: string;
  action: "flashcards" | "tutor" | "planner";
  payload?: { subjectId: string | null; topic: string | null };
}

export function buildRecommendations(args: {
  flashcards: Flashcard[];
  quizResults: QuizResult[];
  assignments: Assignment[];
  examPlans: ExamPlan[];
  sessions: StudySession[];
  now?: number;
}): Recommendation[] {
  const now = args.now ?? Date.now();
  const out: Recommendation[] = [];

  const due = dueFlashcards(args.flashcards, now);
  if (due.length > 0) {
    out.push({
      id: "due-cards",
      text: `You have ${due.length} flashcard${due.length === 1 ? "" : "s"} due for review — a few minutes now keeps them from piling up.`,
      action: "flashcards",
    });
  }

  const masteries = topicMasteries(args.quizResults);
  const weak = weakestTopic(masteries);
  if (weak) {
    out.push({
      id: "weak-topic",
      text: `Your accuracy on ${weak.topic} is ${pct(weak.correct, weak.total)}% — worth a quick review before it shows up on a test.`,
      action: "tutor",
      payload: { subjectId: weak.subjectId === "general" ? null : weak.subjectId, topic: weak.topic },
    });
  }

  const nextExam = [...args.examPlans].filter((e) => e.examDate > now).sort((a, b) => a.examDate - b.examDate)[0];
  if (nextExam) {
    const daysLeft = Math.max(0, Math.round((nextExam.examDate - now) / DAY_MS));
    const doneDays = nextExam.days.filter((d) => d.done).length;
    const remaining = nextExam.days.length - doneDays;
    if (daysLeft <= 3 && remaining > 0) {
      out.push({
        id: "exam-soon",
        text: `"${nextExam.examName}" is in ${daysLeft}d and your exam plan still has ${remaining} day${remaining === 1 ? "" : "s"} left — open the plan to catch up.`,
        action: "planner",
      });
    }
  }

  const studiedToday = args.sessions.some((s) => startOfDay(s.at) === startOfDay(now));
  const studiedYesterday = args.sessions.some((s) => startOfDay(s.at) === startOfDay(now) - DAY_MS);
  if (!studiedToday && studiedYesterday) {
    out.push({ id: "streak-risk", text: "You studied yesterday — come back today to keep your streak alive.", action: "tutor" });
  }

  const overdue = args.assignments.filter((a) => a.completion < 100 && a.dueAt < now).length;
  if (overdue > 0) {
    out.push({
      id: "overdue",
      text: `${overdue} assignment${overdue === 1 ? " is" : "s are"} overdue — tackle the smallest one first to build momentum.`,
      action: "planner",
    });
  }

  return out.slice(0, 4);
}
