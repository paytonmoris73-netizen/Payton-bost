import type { Note } from '../types';

export const sortNotes = (notes: Note[]) =>
  [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);

export function filterNotes(notes: Note[], query: string, folder: string | null): Note[] {
  const q = query.trim().toLowerCase();
  return sortNotes(
    notes.filter((n) => (!folder || n.folder === folder) && (!q || `${n.title}\n${n.body}\n${n.folder}`.toLowerCase().includes(q))),
  );
}
