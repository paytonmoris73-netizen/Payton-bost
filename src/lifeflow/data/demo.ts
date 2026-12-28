import { addDays } from "../lib/dates";
import type { CalendarEvent, Deck, Goal, Habit, Homework, Note, Quiz, StudySession, Task } from "./types";

/**
 * The ONLY place sample content lives. It is never loaded automatically: the user
 * must press "Load demo data", and every item is flagged `demo: true` so it can be
 * identified in the UI and removed in one click.
 */
export function buildDemoData(today: string): {
  tasks: Task[]; events: CalendarEvent[]; notes: Note[]; goals: Goal[]; habits: Habit[]; decks: Deck[]; quizzes: Quiz[]; homework: Homework[]; sessions: StudySession[];
} {
  const now = new Date().toISOString();
  const task = (t: Partial<Task> & Pick<Task, "title">): Task => ({
    id: crypto.randomUUID(),
    description: "",
    category: "personal",
    priority: "medium",
    dueDate: null,
    done: false,
    completedAt: null,
    repeat: "none",
    createdAt: now,
    demo: true,
    ...t,
  });
  const event = (e: Partial<CalendarEvent> & Pick<CalendarEvent, "title" | "date">): CalendarEvent => ({
    id: crypto.randomUUID(),
    description: "",
    location: "",
    allDay: false,
    start: 540,
    end: 600,
    category: "personal",
    repeat: "none",
    repeatUntil: null,
    demo: true,
    ...e,
  });

  const id = () => crypto.randomUUID();
  const card = (front: string, back: string) => ({ id: id(), front, back });
  const q = (prompt: string, options: string[], answer: number) => ({ id: id(), prompt, options, answer });
  const note = (title: string, folder: string, body: string, pinned = false): Note => ({
    id: id(), title, folder, subject: "", tags: [], pinned, createdAt: now, updatedAt: now, demo: true, body,
  });
  // Seven days of sample history so charts and rings have something to show. All flagged Demo.
  const doneCounts = [4, 7, 5, 9, 6, 8, 3];
  const pastDone: Task[] = doneCounts.flatMap((n, i) =>
    Array.from({ length: n }, (_, k) => {
      const day = addDays(today, i - 6);
      return task({ title: `Sample task ${k + 1} (${day.slice(5)})`, category: k % 2 ? "school" : "personal", priority: "low", dueDate: day, done: true, completedAt: new Date(`${day}T${String(9 + (k % 9)).padStart(2, "0")}:30:00`).toISOString() });
    }),
  );
  const sessionCounts = [1, 2, 1, 3, 2, 2, 1];
  const sessions: StudySession[] = sessionCounts.flatMap((n, i) =>
    Array.from({ length: n }, (_, k) => ({
      id: id(), at: new Date(`${addDays(today, i - 6)}T${String(15 + k)}:00:00`).toISOString(), kind: (k % 2 ? "quiz" : "flashcards") as "quiz" | "flashcards",
      title: k % 2 ? "Algebra quiz" : "Algebra Review", correct: 7 + ((i + k) % 3), total: 10, demo: true,
    })),
  );
  return {
    sessions,
    tasks: [
      ...pastDone,
      task({ title: "Finish Science Homework", category: "school", priority: "high", dueDate: today, done: true, completedAt: now }),
      task({ title: "Study for Spanish Test", category: "school", priority: "high", dueDate: today }),
      task({ title: "Clean Room", category: "personal", priority: "low", dueDate: addDays(today, 1) }),
      task({ title: "Plan for Weekend", category: "personal", priority: "low", dueDate: addDays(today, 5) }),
      task({ title: "Reply to project feedback", category: "work", priority: "medium", dueDate: addDays(today, 2) }),
    ],
    events: [
      event({ title: "Math Class", date: today, start: 10 * 60, end: 11 * 60, category: "school", location: "Room 101" }),
      event({ title: "Lunch Break", date: today, start: 12 * 60, end: 12 * 60 + 45, category: "personal" }),
      event({ title: "Study Session", date: today, start: 13 * 60, end: 15 * 60, category: "projects", location: "Library" }),
      event({ title: "Workout", date: today, start: 18 * 60, end: 19 * 60, category: "work", location: "Gym" }),
      event({ title: "History exam", date: addDays(today, 4), start: 10 * 60, end: 12 * 60, category: "school", description: "Chapters 1 to 6." }),
    ],
    notes: [
      note("Math Formulas", "School", "Important formulas for algebra:\n\n- Quadratic formula\n- Difference of squares\n- Slope of a line", true),
      note("Study Tips", "School", "Best ways to study: short sessions, active recall, regular breaks."),
      note("Weekend plans", "Personal", "Long walk, cook something new."),
      note("Project ideas", "Ideas", "A small garden planner."),
    ],
    goals: [
      { id: id(), title: "Get an A in Math", description: "Steady practice until the exam.", targetDate: addDays(today, 60), completed: false, createdAt: now, demo: true, taskIds: [],
        milestones: [{ id: id(), title: "Study for test", done: true }, { id: id(), title: "Complete practice problems", done: true }, { id: id(), title: "Review key concepts", done: true }, { id: id(), title: "Take the final exam", done: false }] },
    ],
    habits: [
      { id: id(), title: "Morning Routine", group: "morning", days: [0, 1, 2, 3, 4, 5, 6], paused: false, completions: [today, addDays(today, -1)], createdAt: now, demo: true },
      { id: id(), title: "Evening Routine", group: "evening", days: [0, 1, 2, 3, 4, 5, 6], paused: false, completions: [addDays(today, -1)], createdAt: now, demo: true },
      { id: id(), title: "Read 20 min", group: "anytime", days: [0, 1, 2, 3, 4, 5, 6], paused: false, completions: [today, addDays(today, -1), addDays(today, -2), addDays(today, -3), addDays(today, -4), addDays(today, -5), addDays(today, -6)], createdAt: now, demo: true },
    ],
    decks: [
      { id: id(), title: "Algebra Review", subject: "Mathematics", createdAt: now, demo: true,
        cards: [card("x^2 - y^2", "(x - y)(x + y)"), card("Slope formula", "(y2 - y1) / (x2 - x1)"), card("Quadratic formula", "x = (-b ± √(b² - 4ac)) / 2a")] },
    ],
    quizzes: [
      { id: id(), title: "Algebra quiz", subject: "Mathematics", createdAt: now, demo: true,
        questions: [q("What is 3x + 2x?", ["5x", "6x", "5x²"], 0), q("Solve x + 4 = 9", ["x = 4", "x = 5", "x = 13"], 1)] },
    ],
    homework: [
      { id: id(), title: "Math Worksheet", subject: "Mathematics", className: "Math", dueDate: today, status: "doing", details: "Questions 1 to 12.", workspace: "", attachments: [], taskId: null, createdAt: now, demo: true },
      { id: id(), title: "Science Project", subject: "Science", className: "Science", dueDate: addDays(today, 1), status: "todo", details: "", workspace: "", attachments: [], taskId: null, createdAt: now, demo: true },
      { id: id(), title: "English Essay", subject: "English", className: "English", dueDate: addDays(today, 4), status: "todo", details: "", workspace: "", attachments: [], taskId: null, createdAt: now, demo: true },
    ],
  };
}
