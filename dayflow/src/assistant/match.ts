/** Finds which saved item a phrase refers to, and admits when it could be several. */
const FILLER = new Set(['the', 'my', 'a', 'an', 'task', 'tasks', 'event', 'note', 'list', 'reminder', 'routine', 'project', 'called', 'named', 'titled', 'please', 'item', 'from', 'on']);

export const words = (s: string) => s.toLowerCase().replace(/[’']s\b/g, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w && !FILLER.has(w));

export function match<T extends { title: string }>(phrase: string, items: T[]): T[] {
  const want = words(phrase);
  if (!want.length) return [];
  const whole = want.join(' ');
  const exact = items.filter((i) => words(i.title).join(' ') === whole);
  if (exact.length) return exact;
  return items.filter((i) => {
    const have = words(i.title);
    return want.every((w) => have.some((h) => h === w || (w.length > 3 && h.startsWith(w))));
  });
}
