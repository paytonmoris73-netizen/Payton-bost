import { isDateString, isValidTimeZone, browserTimeZone } from "../lib/dates";
import {
  CATEGORIES,
  PRIORITIES,
  REPEATS,
  type AppData,
  type CalendarEvent,
  type ChatMessage,
  type Conversation,
  type EventChange,
  type Deck,
  type Goal,
  type Habit,
  type Homework,
  type Note,
  type PlanItem,
  type Proposal,
  type Quiz,
  type StudySession,
  SUBJECTS,
  HABIT_GROUPS,
  type Subject,
  type HabitGroup,
  type HomeworkStatus,
  type Category,
  type Priority,
  type Repeat,
  type Settings,
  type Task,
  type ThemeChoice,
} from "./types";

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 5000) => (typeof v === "string" ? v.slice(0, max) : null);
const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : fallback;

export function defaultSettings(): Settings {
  return { name: "", theme: "dark", timeZone: browserTimeZone(), weekStartsOn: 1, hour12: true, sidebarCollapsed: false, speakReplies: false, voiceRate: 1, voiceURI: "", sounds: false, haptics: false };
}

export function emptyData(): AppData {
  return { version: 1, tasks: [], events: [], notes: [], goals: [], habits: [], decks: [], quizzes: [], sessions: [], homework: [], conversations: [], settings: defaultSettings() };
}

function parseTask(v: unknown): Task | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 300);
  if (!id || !title?.trim()) return null;
  const due = v.dueDate === null || v.dueDate === undefined ? null : isDateString(v.dueDate) ? v.dueDate : null;
  const task: Task = {
    id,
    title,
    description: str(v.description) ?? "",
    category: oneOf<Category>(CATEGORIES, v.category, "other"),
    priority: oneOf<Priority>(PRIORITIES, v.priority, "medium"),
    dueDate: due,
    done: v.done === true,
    completedAt: v.done === true ? (str(v.completedAt, 40) ?? null) : null,
    repeat: oneOf<Repeat>(REPEATS, v.repeat, "none"),
    createdAt: str(v.createdAt, 40) ?? new Date().toISOString(),
  };
  if (typeof v.spawnedNextId === "string") task.spawnedNextId = v.spawnedNextId;
  if (v.demo === true) task.demo = true;
  return task;
}

function parseEvent(v: unknown): CalendarEvent | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 300);
  if (!id || !title?.trim() || !isDateString(v.date)) return null;
  const allDay = v.allDay === true;
  const start = typeof v.start === "number" && v.start >= 0 && v.start < 1440 ? Math.floor(v.start) : 540;
  const end = typeof v.end === "number" && v.end > start && v.end <= 1440 ? Math.floor(v.end) : Math.min(start + 60, 1440);
  const ev: CalendarEvent = {
    id,
    title,
    description: str(v.description) ?? "",
    location: str(v.location, 300) ?? "",
    date: v.date,
    allDay,
    start,
    end,
    category: oneOf<Category>(CATEGORIES, v.category, "other"),
    repeat: oneOf<Repeat>(REPEATS, v.repeat, "none"),
    repeatUntil: isDateString(v.repeatUntil) ? v.repeatUntil : null,
  };
  if (v.demo === true) ev.demo = true;
  return ev;
}

function parseSettings(v: unknown): Settings {
  const d = defaultSettings();
  if (!isRec(v)) return d;
  return {
    name: str(v.name, 80) ?? d.name,
    theme: oneOf<ThemeChoice>(["system", "light", "dark"], v.theme, d.theme),
    timeZone: typeof v.timeZone === "string" && isValidTimeZone(v.timeZone) ? v.timeZone : d.timeZone,
    weekStartsOn: v.weekStartsOn === 0 ? 0 : 1,
    hour12: v.hour12 !== false,
    sidebarCollapsed: v.sidebarCollapsed === true,
    speakReplies: v.speakReplies === true,
    voiceRate: typeof v.voiceRate === "number" && v.voiceRate >= 0.5 && v.voiceRate <= 2 ? v.voiceRate : 1,
    voiceURI: str(v.voiceURI, 300) ?? "",
    sounds: v.sounds === true,
    haptics: v.haptics === true,
  };
}

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strList = (v: unknown, max = 60) => arr(v).filter((x): x is string => typeof x === "string").map((x) => x.slice(0, max));
const subj = (v: unknown): Subject => oneOf<Subject>(SUBJECTS, v, "Other");
const iso = (v: unknown) => str(v, 40) ?? new Date().toISOString();
const num = (v: unknown, fallback = 0) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
function demo<T extends { demo?: boolean }>(o: NoInfer<T>, v: Rec): T {
  return v.demo === true ? { ...o, demo: true } : o;
}

function parseNote(v: unknown): Note | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  if (!id) return null;
  return demo<Note>({
    id, title: str(v.title, 300) ?? "", body: str(v.body, 100_000) ?? "", folder: str(v.folder, 80) ?? "",
    tags: strList(v.tags), subject: v.subject === "" ? "" : subj(v.subject), pinned: v.pinned === true,
    createdAt: iso(v.createdAt), updatedAt: iso(v.updatedAt),
  }, v);
}

function parseGoal(v: unknown): Goal | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 300);
  if (!id || !title?.trim()) return null;
  const milestones = arr(v.milestones).flatMap((m) => {
    if (!isRec(m)) return [];
    const mid = str(m.id, 100);
    const mt = str(m.title, 300);
    return mid && mt?.trim() ? [{ id: mid, title: mt, done: m.done === true }] : [];
  });
  return demo<Goal>({
    id, title, description: str(v.description) ?? "", targetDate: isDateString(v.targetDate) ? v.targetDate : null,
    milestones, taskIds: strList(v.taskIds, 100), completed: v.completed === true, createdAt: iso(v.createdAt),
  }, v);
}

function parseHabit(v: unknown): Habit | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 200);
  if (!id || !title?.trim()) return null;
  const days = arr(v.days).filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6);
  return demo<Habit>({
    id, title, group: oneOf<HabitGroup>(HABIT_GROUPS, v.group, "anytime"), days: days.length ? [...new Set(days)] : [0, 1, 2, 3, 4, 5, 6],
    paused: v.paused === true, completions: arr(v.completions).filter(isDateString), createdAt: iso(v.createdAt),
  }, v);
}

function parseDeck(v: unknown): Deck | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 200);
  if (!id || !title?.trim()) return null;
  const cards = arr(v.cards).flatMap((c) => {
    if (!isRec(c)) return [];
    const cid = str(c.id, 100), f = str(c.front, 2000), b = str(c.back, 2000);
    if (!(cid && f?.trim() && b?.trim())) return [];
    const card: Deck["cards"][number] = { id: cid, front: f, back: b };
    if (typeof c.box === "number" && c.box >= 0 && c.box <= 4) card.box = Math.floor(c.box);
    if (isDateString(c.due)) card.due = c.due;
    return [card];
  });
  return demo<Deck>({ id, title, subject: subj(v.subject), cards, createdAt: iso(v.createdAt) }, v);
}

function parseQuiz(v: unknown): Quiz | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 200);
  if (!id || !title?.trim()) return null;
  const questions = arr(v.questions).flatMap((q) => {
    if (!isRec(q)) return [];
    const qid = str(q.id, 100), prompt = str(q.prompt, 2000);
    const options = strList(q.options, 500);
    const answer = num(q.answer, -1);
    if (!(qid && prompt?.trim() && options.length >= 2 && Number.isInteger(answer) && answer >= 0 && answer < options.length)) return [];
    const out: Quiz["questions"][number] = { id: qid, prompt, options, answer };
    if (num(q.seen) > 0) out.seen = Math.floor(num(q.seen));
    if (num(q.missed) > 0) out.missed = Math.floor(num(q.missed));
    return [out];
  });
  return demo<Quiz>({ id, title, subject: subj(v.subject), questions, createdAt: iso(v.createdAt) }, v);
}

function parseSession(v: unknown): StudySession | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 200);
  if (!id || title === null) return null;
  const total = Math.max(0, Math.floor(num(v.total)));
  return { id, at: iso(v.at), kind: v.kind === "quiz" ? "quiz" : "flashcards", title, total, correct: Math.min(total, Math.max(0, Math.floor(num(v.correct)))), ...(v.demo === true ? { demo: true } : {}) };
}

function parseHomework(v: unknown): Homework | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title, 300);
  if (!id || !title?.trim()) return null;
  const attachments = arr(v.attachments).flatMap((a) =>
    isRec(a) && typeof a.name === "string" ? [{ name: a.name.slice(0, 200), size: num(a.size), type: str(a.type, 100) ?? "" }] : []);
  return demo<Homework>({
    id, title, subject: subj(v.subject), className: str(v.className, 100) ?? "", dueDate: isDateString(v.dueDate) ? v.dueDate : null,
    status: oneOf<HomeworkStatus>(["todo", "doing", "done"], v.status, "todo"), details: str(v.details) ?? "", workspace: str(v.workspace, 100_000) ?? "",
    attachments, taskId: str(v.taskId, 100), createdAt: iso(v.createdAt),
  }, v);
}

export function parseProposal(v: unknown): Proposal | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  if (!id) return null;
  const status = oneOf<Proposal["status"]>(["pending", "accepted", "dismissed"], v.status, "pending");
  if (v.kind === "plan") {
    const items = arr(v.items).flatMap((i) => {
      if (!isRec(i)) return [];
      const iid = str(i.id, 100), title = str(i.title, 300);
      if (!iid || !title?.trim() || !isDateString(i.date)) return [];
      const kind = i.kind === "task" ? "task" : "event";
      const start = typeof i.start === "number" && i.start >= 0 && i.start < 1440 ? Math.floor(i.start) : 540;
      const end = typeof i.end === "number" && i.end > start && i.end <= 1440 ? Math.floor(i.end) : Math.min(start + 60, 1440);
      return [{ id: iid, kind, title, date: i.date, start, end, category: oneOf<Category>(CATEGORIES, i.category, "other") } as PlanItem];
    });
    return { id, status, kind: "plan", summary: str(v.summary, 2000) ?? "", items };
  }
  if (v.kind === "changes") {
    const changes = arr(v.changes).flatMap((c): EventChange[] => {
      if (!isRec(c)) return [];
      const cid = str(c.id, 100), eventId = str(c.eventId, 100), title = str(c.title, 300);
      if (!cid || !eventId || !title || !isRec(c.from) || !isDateString(c.from.date)) return [];
      const from = { date: c.from.date, start: num(c.from.start), end: num(c.from.end, 60), allDay: c.from.allDay === true };
      const to = isRec(c.to) && isDateString(c.to.date) ? { date: c.to.date, start: num(c.to.start), end: num(c.to.end, 60) } : undefined;
      const action = c.action === "delete" ? "delete" : "move";
      if (action === "move" && !to) return [];
      return [{ id: cid, eventId, title, action, recurring: c.recurring === true, from, ...(to ? { to } : {}) }];
    });
    return { id, status, kind: "changes", summary: str(v.summary, 2000) ?? "", changes };
  }
  if (v.kind === "lesson") {
    const sections = arr(v.sections).flatMap((x) => (isRec(x) && str(x.heading, 200)?.trim() && str(x.body, 6000)?.trim() ? [{ heading: x.heading as string, body: x.body as string }] : []));
    return { id, status, kind: "lesson", title: str(v.title, 200) ?? "Lesson", subject: subj(v.subject), summary: str(v.summary, 2000) ?? "", sections, practice: strList(v.practice, 500).slice(0, 12) };
  }
  if (v.kind === "deck") {
    const cards = arr(v.cards).flatMap((c) => (isRec(c) && str(c.front, 2000)?.trim() && str(c.back, 2000)?.trim() ? [{ front: c.front as string, back: c.back as string }] : []));
    return { id, status, kind: "deck", title: str(v.title, 200) ?? "Deck", subject: subj(v.subject), cards };
  }
  if (v.kind === "quiz") {
    const questions = arr(v.questions).flatMap((q) => {
      if (!isRec(q)) return [];
      const options = strList(q.options, 500);
      const answer = num(q.answer, -1);
      return str(q.prompt, 2000)?.trim() && options.length >= 2 && Number.isInteger(answer) && answer >= 0 && answer < options.length ? [{ prompt: q.prompt as string, options, answer }] : [];
    });
    return { id, status, kind: "quiz", title: str(v.title, 200) ?? "Quiz", subject: subj(v.subject), questions };
  }
  return null;
}

function parseConversation(v: unknown): Conversation | null {
  if (!isRec(v)) return null;
  const id = str(v.id, 100);
  if (!id) return null;
  const messages = arr(v.messages).flatMap((m): ChatMessage[] => {
    if (!isRec(m)) return [];
    const mid = str(m.id, 100), content = str(m.content, 50_000);
    if (!mid || content === null || (m.role !== "user" && m.role !== "assistant")) return [];
    const proposal = parseProposal(m.proposal);
    return [{ id: mid, role: m.role, content, at: iso(m.at), ...(m.error === true ? { error: true } : {}), ...(proposal ? { proposal } : {}) }];
  });
  return { id, title: str(v.title, 120) ?? "Conversation", messages, createdAt: iso(v.createdAt), updatedAt: iso(v.updatedAt) };
}

const list = <T,>(v: unknown, f: (x: unknown) => T | null): T[] => arr(v).map(f).filter((x): x is T => x !== null);

/** Parses untrusted stored JSON into a well-formed AppData, dropping invalid records. */
export function parseAppData(raw: unknown): AppData {
  if (!isRec(raw)) return emptyData();
  return {
    version: 1,
    tasks: Array.isArray(raw.tasks) ? raw.tasks.map(parseTask).filter((t): t is Task => t !== null) : [],
    events: Array.isArray(raw.events) ? raw.events.map(parseEvent).filter((e): e is CalendarEvent => e !== null) : [],
    notes: list(raw.notes, parseNote),
    goals: list(raw.goals, parseGoal),
    habits: list(raw.habits, parseHabit),
    decks: list(raw.decks, parseDeck),
    quizzes: list(raw.quizzes, parseQuiz),
    sessions: list(raw.sessions, parseSession),
    homework: list(raw.homework, parseHomework),
    conversations: list(raw.conversations, parseConversation),
    settings: parseSettings(raw.settings),
  };
}
