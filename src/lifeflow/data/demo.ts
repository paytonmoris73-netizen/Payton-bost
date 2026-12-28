import { addDays } from "../lib/dates";
import type { CalendarEvent, Deck, Goal, Habit, Homework, Note, Quiz, Task } from "./types";

/**
 * The ONLY place sample content lives. It is never loaded automatically: the user
 * must press "Load demo data", and every item is flagged `demo: true` so it can be
 * identified in the UI and removed in one click.
 */
export function buildDemoData(today: string): {
  tasks: Task[]; events: CalendarEvent[]; notes: Note[]; goals: Goal[]; habits: Habit[]; decks: Deck[]; quizzes: Quiz[]; homework: Homework[];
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
  return {
    tasks: [
      task({ title: "Finish science lab write-up", category: "school", priority: "high", dueDate: addDays(today, 1) }),
      task({ title: "Reply to project feedback", category: "work", priority: "medium", dueDate: today }),
      task({ title: "Read chapter 4", category: "school", priority: "low", dueDate: today }),
      task({ title: "Book dentist appointment", category: "personal", priority: "medium", dueDate: addDays(today, 3) }),
      task({ title: "Hand in expense report", category: "work", priority: "high", dueDate: addDays(today, -1) }),
      task({ title: "Water the plants", category: "personal", priority: "low", dueDate: today, repeat: "weekly" }),
    ],
    events: [
      event({ title: "Morning run", date: today, start: 7 * 60, end: 7 * 60 + 45, category: "personal", repeat: "daily" }),
      event({ title: "Mathematics class", date: today, start: 9 * 60 + 30, end: 10 * 60 + 30, category: "school", location: "Room 204" }),
      event({ title: "Study session: chemistry", date: today, start: 14 * 60, end: 15 * 60 + 30, category: "school" }),
      event({ title: "Project sync", date: today, start: 16 * 60, end: 16 * 60 + 30, category: "work", location: "Video call" }),
      event({ title: "Dinner with family", date: addDays(today, 1), start: 18 * 60 + 30, end: 20 * 60, category: "personal" }),
      event({ title: "History exam", date: addDays(today, 4), start: 10 * 60, end: 12 * 60, category: "school", description: "Chapters 1 to 6." }),
      event({ title: "Team planning day", date: addDays(today, 6), allDay: true, category: "work" }),
    ],
    notes: [
      { id: id(), title: "Chemistry: reaction types", folder: "School", subject: "Science", tags: ["chemistry", "revision"], pinned: true, createdAt: now, updatedAt: now, demo: true,
        body: "Five common reaction types:\n\n- Synthesis: A + B -> AB\n- Decomposition: AB -> A + B\n- Single replacement\n- Double replacement\n- Combustion" },
      { id: id(), title: "Ideas for the weekend", folder: "", subject: "", tags: ["personal"], pinned: false, createdAt: now, updatedAt: now, demo: true,
        body: "Long walk, cook something new, call grandparents." },
    ],
    goals: [
      { id: id(), title: "Read 12 books this year", description: "One a month, mixed fiction and non-fiction.", targetDate: addDays(today, 180), completed: false, createdAt: now, demo: true, taskIds: [],
        milestones: [{ id: id(), title: "Finish book 1", done: true }, { id: id(), title: "Finish book 3", done: false }, { id: id(), title: "Finish book 6", done: false }] },
    ],
    habits: [
      { id: id(), title: "Morning stretch", group: "morning", days: [0, 1, 2, 3, 4, 5, 6], paused: false, completions: [today, addDays(today, -1)], createdAt: now, demo: true },
      { id: id(), title: "Read for 20 minutes", group: "evening", days: [1, 2, 3, 4, 5], paused: false, completions: [], createdAt: now, demo: true },
    ],
    decks: [
      { id: id(), title: "Spanish: greetings", subject: "Languages", createdAt: now, demo: true,
        cards: [card("Hola", "Hello"), card("Buenos días", "Good morning"), card("¿Cómo estás?", "How are you?"), card("Gracias", "Thank you")] },
    ],
    quizzes: [
      { id: id(), title: "Geography basics", subject: "Geography", createdAt: now, demo: true,
        questions: [q("Which is the longest river in South America?", ["Amazon", "Orinoco", "Paraná"], 0), q("What is the capital of Australia?", ["Sydney", "Canberra", "Melbourne"], 1)] },
    ],
    homework: [
      { id: id(), title: "Algebra worksheet 5", subject: "Mathematics", className: "Maths 9B", dueDate: addDays(today, 2), status: "doing", details: "Questions 1 to 12.",
        workspace: "Stuck on question 7: factorising x^2 + 5x + 6.", attachments: [], taskId: null, createdAt: now, demo: true },
    ],
  };
}
