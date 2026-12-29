/**
 * Three-way merge for offline and shared edits.
 * base = what the edit started from, mine = my edit, theirs = what the server has now.
 * Changes only one side made are kept. If both changed the same field differently, the server
 * (already saved, possibly newer) wins and the field is reported so nothing disappears silently.
 */
export type Doc = Record<string, unknown>;

export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => k in b && same((a as Doc)[k], (b as Doc)[k]));
}

const isMap = (v: unknown): v is Doc => !!v && typeof v === 'object' && !Array.isArray(v);
const hasIds = (v: unknown): v is { id: string }[] => Array.isArray(v) && v.every((x) => isMap(x) && typeof x.id === 'string');

function mergeValue(base: unknown, mine: unknown, theirs: unknown, path: string, conflicts: string[]): unknown {
  if (same(mine, theirs) || same(mine, base)) return theirs;
  if (same(theirs, base)) return mine;
  if (isMap(mine) && isMap(theirs)) return mergeMap(isMap(base) ? base : {}, mine, theirs, path + '.', conflicts);
  if (hasIds(mine) && hasIds(theirs)) {
    const byId = (list: unknown) => Object.fromEntries((hasIds(list) ? list : []).map((x) => [x.id, x]));
    const merged = mergeMap(byId(base), byId(mine), byId(theirs), path + '.', conflicts);
    const order = [...new Set([...mine, ...theirs].map((x) => x.id))];
    return order.filter((id) => id in merged).map((id) => merged[id]);
  }
  // Sets of strings (completed steps, days): apply my additions and removals to theirs.
  if (Array.isArray(mine) && Array.isArray(theirs) && [...mine, ...theirs].every((x) => typeof x !== 'object')) {
    const was = new Set(Array.isArray(base) ? base : []);
    const removed = new Set([...was].filter((x) => !mine.includes(x)));
    return [...theirs.filter((x) => !removed.has(x)), ...mine.filter((x) => !was.has(x) && !theirs.includes(x))];
  }
  conflicts.push(path);
  return theirs;
}

function mergeMap(base: Doc, mine: Doc, theirs: Doc, path: string, conflicts: string[]): Doc {
  const out: Doc = {};
  for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const value = mergeValue(base[key], mine[key], theirs[key], path + key, conflicts);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

export interface Merged {
  /** null = the document should not exist. */
  data: Doc | null;
  conflicts: string[];
}

export function merge(base: Doc | null, mine: Doc | null, theirs: Doc | null): Merged {
  if (mine === null) {
    // Delete only if nobody changed it since I last saw it.
    if (theirs && base && !same(base, theirs)) return { data: theirs, conflicts: ['deleted'] };
    return { data: null, conflicts: [] };
  }
  if (!theirs) return base ? { data: null, conflicts: same(base, mine) ? [] : ['deleted'] } : { data: mine, conflicts: [] };
  const conflicts: string[] = [];
  return { data: mergeMap(base ?? {}, mine, theirs, '', conflicts), conflicts };
}
