// All "days" are local calendar days expressed as YYYY-MM-DD keys.
// Arithmetic runs at UTC noon so daylight-saving changes can't skip or repeat a day.

const pad = (n: number) => String(n).padStart(2, '0');

export const toDateKey = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const toUtc = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
};

const fromUtc = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export const addDays = (key: string, n: number): string => {
  const d = toUtc(key);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtc(d);
};

export const dayOfWeek = (key: string): number => toUtc(key).getUTCDay();

export const dayNumber = (key: string): number => Math.floor(toUtc(key).getTime() / 86_400_000);

/** Weeks start on Monday; the week key is that Monday's date. */
export const weekKey = (key: string): string => addDays(key, -((dayOfWeek(key) + 6) % 7));

export const weekDays = (key: string): string[] => {
  const start = weekKey(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const dayName = (dow: number) => DAYS[dow];
export const monthName = (month: number) => MONTHS[month];
export const longDate = (key: string) => {
  const d = toUtc(key);
  return `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};
export const shortDate = (key: string) => {
  const d = toUtc(key);
  return `${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}`;
};

/** Calendar grid for a month, Monday first; null pads the leading blanks. */
export const monthGrid = (year: number, month: number): (string | null)[] => {
  const first = `${year}-${pad(month + 1)}-01`;
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (dayOfWeek(first) + 6) % 7;
  return [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => addDays(first, i))];
};

export const greeting = (hour: number) =>
  hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
