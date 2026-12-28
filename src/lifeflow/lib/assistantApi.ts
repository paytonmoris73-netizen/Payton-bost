import { authHeaders } from "../data/supabase/client";
import { getSnapshot, newId } from "../data/store";
import { CATEGORIES, SUBJECTS, type AssistantMode, type Category, type EventChange, type PlanItem, type Proposal, type Subject } from "../data/types";
import { inputToMinutes, isDateString } from "./dates";

export interface ChatResult { text: string; proposals: Proposal[]; error: string | null }

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const subject = (v: unknown): Subject => ((SUBJECTS as readonly string[]).includes(v as string) ? (v as Subject) : "Other");

/**
 * Turns a model tool call into a pending Proposal. The model's output is untrusted:
 * every field is validated and anything malformed is dropped. Returns null if nothing usable remains.
 */
export function toProposal(name: string, input: unknown): Proposal | null {
  if (!isRec(input)) return null;
  const base = { id: newId(), status: "pending" as const };
  if (name === "propose_plan") {
    const raw = Array.isArray(input.items) ? input.items : [];
    const items: PlanItem[] = [];
    for (const i of raw.slice(0, 20)) {
      if (!isRec(i)) continue;
      const title = s(i.title, 300);
      if (!title || !isDateString(i.date)) continue;
      const kind = i.kind === "task" ? "task" : "event";
      const category = (CATEGORIES as readonly string[]).includes(i.category as string) ? (i.category as Category) : "other";
      if (kind === "event") {
        const st = inputToMinutes(s(i.start, 5));
        const en = inputToMinutes(s(i.end, 5));
        if (st === null || en === null || en <= st) continue;
        items.push({ id: newId(), kind, title, date: i.date, start: st, end: en, category });
      } else items.push({ id: newId(), kind, title, date: i.date, start: 0, end: 0, category });
    }
    return items.length ? { ...base, kind: "plan", summary: s(input.summary, 2000), items } : null;
  }
  if (name === "propose_event_changes") {
    const events = getSnapshot().events;
    const changes: EventChange[] = [];
    for (const c of (Array.isArray(input.changes) ? input.changes : []).slice(0, 10)) {
      if (!isRec(c)) continue;
      const ev = events.find((e) => e.id === c.eventId);
      if (!ev) continue; // The model must only touch events that really exist.
      const from = { date: ev.date, start: ev.start, end: ev.end, allDay: ev.allDay };
      const recurring = ev.repeat !== "none";
      if (c.action === "delete") { changes.push({ id: newId(), eventId: ev.id, title: ev.title, action: "delete", recurring, from }); continue; }
      const st = inputToMinutes(s(c.start, 5)), en = inputToMinutes(s(c.end, 5));
      const date = isDateString(c.date) ? c.date : ev.date;
      const start = st ?? ev.start;
      const end = en ?? (st !== null ? Math.min(1440, st + (ev.end - ev.start)) : ev.end);
      if (end <= start || (date === ev.date && start === ev.start && end === ev.end)) continue;
      changes.push({ id: newId(), eventId: ev.id, title: ev.title, action: "move", recurring, from, to: { date, start, end } });
    }
    return changes.length ? { ...base, kind: "changes", summary: s(input.summary, 2000), changes } : null;
  }
  if (name === "propose_lesson") {
    const sections = (Array.isArray(input.sections) ? input.sections : []).slice(0, 8).flatMap((x) =>
      isRec(x) && s(x.heading, 200) && s(x.body, 6000) ? [{ heading: s(x.heading, 200), body: s(x.body, 6000) }] : []);
    const practice = (Array.isArray(input.practice) ? input.practice : []).filter((p): p is string => typeof p === "string" && p.trim() !== "").map((p) => p.trim().slice(0, 500)).slice(0, 8);
    return sections.length ? { ...base, kind: "lesson", title: s(input.title, 200) || "Lesson", subject: subject(input.subject), summary: s(input.summary, 2000), sections, practice } : null;
  }
  if (name === "propose_flashcards") {
    const cards = (Array.isArray(input.cards) ? input.cards : []).slice(0, 40).flatMap((c) =>
      isRec(c) && s(c.front, 2000) && s(c.back, 2000) ? [{ front: s(c.front, 2000), back: s(c.back, 2000) }] : []);
    return cards.length ? { ...base, kind: "deck", title: s(input.title, 200) || "New deck", subject: subject(input.subject), cards } : null;
  }
  if (name === "propose_quiz") {
    const questions = (Array.isArray(input.questions) ? input.questions : []).slice(0, 20).flatMap((q) => {
      if (!isRec(q)) return [];
      const options = (Array.isArray(q.options) ? q.options : []).filter((o): o is string => typeof o === "string" && o.trim() !== "").map((o) => o.trim().slice(0, 500)).slice(0, 4);
      const answer = typeof q.answer === "number" ? Math.floor(q.answer) : -1;
      return s(q.prompt, 2000) && options.length >= 2 && answer >= 0 && answer < options.length ? [{ prompt: s(q.prompt, 2000), options, answer }] : [];
    });
    return questions.length ? { ...base, kind: "quiz", title: s(input.title, 200) || "New quiz", subject: subject(input.subject), questions } : null;
  }
  return null;
}

/** Streams a reply from the LifeFlow server. Never throws: failures come back in `error`. */
export async function streamChat(args: {
  messages: { role: "user" | "assistant"; content: string }[];
  context: string;
  mode: AssistantMode;
  signal: AbortSignal;
  onText: (acc: string) => void;
}): Promise<ChatResult> {
  let text = "";
  const proposals: Proposal[] = [];
  let error: string | null = null;
  try {
    const res = await fetch("/api/lifeflow/ai/chat", {
      method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) }, signal: args.signal,
      body: JSON.stringify({ messages: args.messages, context: args.context, mode: args.mode }),
    });
    if (!res.ok || !res.body) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(j?.error ?? "The assistant is unavailable right now.");
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const parts = buf.split("\n\n");
      buf = parts.pop() ?? "";
      for (const p of parts) {
        const line = p.split("\n").find((l) => l.startsWith("data: "));
        if (!line) continue;
        const ev = JSON.parse(line.slice(6)) as { type: string; text?: string; message?: string; name?: string; input?: unknown };
        if (ev.type === "delta" && ev.text) { text += ev.text; args.onText(text); }
        else if (ev.type === "proposal" && ev.name) { const pr = toProposal(ev.name, ev.input); if (pr) proposals.push(pr); }
        else if (ev.type === "error") error = ev.message ?? "The assistant could not complete that request.";
      }
    }
  } catch (e) {
    if (!args.signal.aborted) error = e instanceof Error ? e.message : "Something went wrong.";
  }
  return { text, proposals, error };
}
