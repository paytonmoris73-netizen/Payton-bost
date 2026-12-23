import crypto from "node:crypto";
import { db, type User } from "./db.js";
import { appUrl } from "./billing.js";
import { sendReminderEmail, verificationRequired } from "./mail.js";

/** A reminder is sent at most this long after its time; a late send (after downtime) is dropped. */
const MAX_LATE_MIN = 180;

export function validTimezone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Parses "HH:MM" (24h) to minutes since midnight, or null if it isn't valid. */
export function parseTime(s: unknown): number | null {
  const m = typeof s === "string" ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** The user's local calendar date and minutes-since-midnight at `now`. */
export function localParts(now: Date, tz: string): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

export function isDue(now: Date, tz: string, time: string, lastSent: string | null): boolean {
  const t = parseTime(time);
  if (t === null) return false;
  const { date, minutes } = localParts(now, tz);
  if (lastSent === date) return false; // already handled today
  const late = minutes - t;
  return late >= 0 && late <= MAX_LATE_MIN;
}

/** Consecutive active days ending the day before `today` (today isn't finished yet). */
export function streakBefore(days: string[], today: string): number {
  const set = new Set(days);
  const d = new Date(`${today}T00:00:00Z`);
  let n = 0;
  for (;;) {
    d.setUTCDate(d.getUTCDate() - 1);
    if (!set.has(d.toISOString().slice(0, 10))) return n;
    n++;
  }
}

export function ensureUnsubToken(userId: number): string {
  const row = db.prepare("SELECT unsub_token FROM users WHERE id = ?").get(userId) as { unsub_token: string | null };
  if (row.unsub_token) return row.unsub_token;
  const token = crypto.randomBytes(24).toString("base64url");
  db.prepare("UPDATE users SET unsub_token = ? WHERE id = ?").run(token, userId);
  return token;
}

function readState(userId: number): { plan?: { date?: string } | null; days?: string[] } | null {
  const row = db.prepare("SELECT json FROM state WHERE user_id = ?").get(userId) as { json: string } | undefined;
  try {
    return row ? JSON.parse(row.json) : null;
  } catch {
    return null;
  }
}

let running = false;

/** Sends every reminder that is due at `now`. Returns how many emails went out. */
export async function runReminderTick(now = new Date()): Promise<number> {
  if (running) return 0; // never overlap with a slow previous tick
  running = true;
  let sent = 0;
  try {
    const users = db
      .prepare("SELECT * FROM users WHERE reminder_enabled = 1 AND reminder_time IS NOT NULL")
      .all() as unknown as User[];
    for (const u of users) {
      if (verificationRequired && !u.email_verified_at) continue;
      const tz = validTimezone(u.timezone) ? u.timezone : "UTC";
      if (!isDue(now, tz, u.reminder_time!, u.reminder_last_sent)) continue;
      const { date } = localParts(now, tz);
      // Mark as handled BEFORE sending: if anything goes wrong we'd rather miss a nudge than send twice.
      db.prepare("UPDATE users SET reminder_last_sent = ? WHERE id = ?").run(date, u.id);
      const state = readState(u.id);
      if (state?.plan?.date === date) continue; // they've already planned today
      const token = ensureUnsubToken(u.id);
      await sendReminderEmail(
        u.email,
        `${appUrl}/`,
        `${appUrl}/?unsubscribe=${token}`,
        streakBefore(Array.isArray(state?.days) ? state!.days! : [], date),
      );
      sent++;
    }
  } finally {
    running = false;
  }
  return sent;
}

export function startReminderScheduler() {
  const every = Number(process.env.REMINDER_TICK_MS) || 60_000; // env override exists for tests
  setInterval(() => {
    runReminderTick().catch((err) => console.error("Reminder tick failed:", err instanceof Error ? err.message : err));
  }, every).unref();
}
