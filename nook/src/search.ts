/** Universal search: a plain substring index over everything already in the store. No fuzzy ranking magic — just real matches, so results are always explainable. */
import type { Assignment, Conversation, Flashcard, Mistake, Note } from "./types";

export type SearchKind = "conversation" | "note" | "flashcard" | "assignment" | "mistake";

export interface SearchResult {
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
}

export function searchAll(
  query: string,
  data: { conversations: Conversation[]; notes: Note[]; flashcards: Flashcard[]; assignments: Assignment[]; mistakes: Mistake[] },
): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const out: SearchResult[] = [];

  for (const c of data.conversations) {
    if (c.title.toLowerCase().includes(q) || c.messages.some((m) => m.text.toLowerCase().includes(q))) {
      out.push({ id: c.id, kind: "conversation", title: c.title, subtitle: "Tutor conversation" });
    }
  }
  for (const n of data.notes) {
    if (n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)) {
      out.push({ id: n.id, kind: "note", title: n.title || "Untitled note", subtitle: "Note" });
    }
  }
  const seenDecks = new Set<string>();
  for (const f of data.flashcards) {
    if ((f.front.toLowerCase().includes(q) || f.back.toLowerCase().includes(q)) && !seenDecks.has(f.deckId)) {
      seenDecks.add(f.deckId);
      out.push({ id: f.deckId, kind: "flashcard", title: f.front, subtitle: "Flashcard deck" });
    }
  }
  for (const a of data.assignments) {
    if (a.title.toLowerCase().includes(q) || a.notes.toLowerCase().includes(q)) {
      out.push({ id: a.id, kind: "assignment", title: a.title, subtitle: "Assignment" });
    }
  }
  for (const m of data.mistakes) {
    if (m.topic.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) {
      out.push({ id: m.id, kind: "mistake", title: m.description.slice(0, 60), subtitle: `Mistake · ${m.topic}` });
    }
  }
  return out.slice(0, 30);
}
