/**
 * Timestamp helpers.
 *
 * SQLite's datetime('now') produces UTC text like "2026-12-25 01:02:03" with no
 * time zone marker. All timestamps the server writes use that same format so
 * that text comparisons such as `started_at > datetime('now', '-24 hours')`
 * stay correct. (An ISO string like "2026-12-25T01:02:03.000Z" compares as
 * later than any same-day SQLite value, because "T" sorts after a space.)
 */

/** Format a Date as SQLite UTC text: "YYYY-MM-DD HH:MM:SS". */
export function toSqlTime(date: Date = new Date()): string {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Parse a timestamp read from the database as UTC.
 * `new Date("2026-12-25 01:02:03")` would be read as local time, which is
 * hours off on any machine that isn't set to UTC.
 */
export function parseDbTime(value: string | null | undefined): number {
  if (!value) return NaN;
  const s = String(value).trim();
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(s)) return new Date(s).getTime();
  return new Date(s.replace(' ', 'T') + 'Z').getTime();
}

/** Hours elapsed since a database timestamp (Infinity when missing or invalid). */
export function hoursSince(value: string | null | undefined): number {
  const t = parseDbTime(value);
  return Number.isNaN(t) ? Infinity : (Date.now() - t) / (1000 * 60 * 60);
}
