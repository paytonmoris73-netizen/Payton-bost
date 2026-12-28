import { addDays } from "../lib/dates";
import type { CalendarEvent, Task } from "./types";

/**
 * The ONLY place sample content lives. It is never loaded automatically: the user
 * must press "Load demo data", and every item is flagged `demo: true` so it can be
 * identified in the UI and removed in one click.
 */
export function buildDemoData(today: string): { tasks: Task[]; events: CalendarEvent[] } {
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
  };
}
