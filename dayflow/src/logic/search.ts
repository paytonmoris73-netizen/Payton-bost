import type { CalendarEvent, Note, Project, Routine, SharedList, Task } from '../types';

export type Kind = 'task' | 'note' | 'idea' | 'event' | 'routine' | 'list' | 'project';
export const KINDS: [Kind, string][] = [['task', 'Tasks'], ['note', 'Notes'], ['idea', 'Ideas'], ['event', 'Events'], ['routine', 'Routines'], ['list', 'Lists'], ['project', 'Projects']];

export interface Entry {
  kind: Kind;
  id: string;
  title: string;
  /** Secondary text that is also searched. */
  detail: string;
  at: number;
  titleLower: string;
  detailLower: string;
}

export const IDEAS_FOLDER = 'Ideas';

export interface Searchable {
  tasks: Task[];
  notes: Note[];
  events: CalendarEvent[];
  routines: Routine[];
  lists: SharedList[];
  projects: Project[];
}

const entry = (kind: Kind, id: string, title: string, detail: string, at: number): Entry => ({
  kind, id, title: title || 'Untitled', detail, at, titleLower: title.toLowerCase(), detailLower: detail.toLowerCase(),
});

/** Built once per data change, so each keystroke only scans strings. */
export function buildIndex(s: Searchable): Entry[] {
  const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' · ');
  return [
    ...s.tasks.map((t) => entry('task', t.id, t.title, join(t.category, t.description, t.notes, ...(t.subtasks ?? []).map((x) => x.title)), t.createdAt)),
    ...s.notes.map((n) => entry(n.folder === IDEAS_FOLDER ? 'idea' : 'note', n.id, n.title || n.body.slice(0, 60), join(n.body, n.folder), n.updatedAt)),
    ...s.events.map((e) => entry('event', e.id, e.title, join(e.description, e.date), e.createdAt)),
    ...s.routines.map((r) => entry('routine', r.id, r.title, join(...(r.steps ?? []).map((x) => x.title)), r.createdAt)),
    ...s.lists.map((l) => entry('list', l.id, l.title, join(...Object.values(l.items ?? {}).map((i) => i.title)), l.createdAt)),
    ...s.projects.map((p) => entry('project', p.id, p.title, p.description, p.createdAt)),
  ];
}

export function search(index: Entry[], query: string, kind: Kind | null = null, max = 50): Entry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits: [number, Entry][] = [];
  for (const e of index) {
    if (kind && e.kind !== kind) continue;
    let score = 0;
    for (const w of words) {
      const i = e.titleLower.indexOf(w);
      if (i === 0) score += 6;
      else if (i > 0) score += e.titleLower[i - 1] === ' ' ? 4 : 3;
      else if (e.detailLower.includes(w)) score += 1;
      else { score = -1; break; }
    }
    if (score > 0) hits.push([score, e]);
  }
  return hits.sort((a, b) => b[0] - a[0] || b[1].at - a[1].at).slice(0, max).map((h) => h[1]);
}

/** Splits text so matching parts can be highlighted. */
export function highlight(text: string, query: string): { text: string; match: boolean }[] {
  const words = query.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!words.length) return [{ text, match: false }];
  return text.split(new RegExp(`(${words.join('|')})`, 'gi')).map((part, i) => ({ text: part, match: i % 2 === 1 })).filter((p) => p.text);
}

/** A short window of the detail text around the first match. */
export function snippet(detail: string, query: string, size = 90): string {
  const word = query.toLowerCase().split(/\s+/).find((w) => w && detail.toLowerCase().includes(w));
  const at = word ? Math.max(0, detail.toLowerCase().indexOf(word) - 24) : 0;
  return (at ? '…' : '') + detail.slice(at, at + size).replace(/\n/g, ' ');
}
