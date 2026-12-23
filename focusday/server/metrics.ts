/**
 * `npm run metrics` — an aggregate funnel from your own database, for user testing.
 * It prints counts only (no emails, no plan text), and sends nothing anywhere, so it needs no tracking
 * scripts and stays consistent with the privacy policy ("no analytics trackers").
 *
 * Optional: `npm run metrics -- --since 2026-12-30` only counts accounts created on/after that date (UTC).
 */
import "dotenv/config";
import { db } from "./db.js";

const sinceArg = process.argv.indexOf("--since");
const since = sinceArg > -1 ? Date.parse(`${process.argv[sinceArg + 1]}T00:00:00Z`) : 0;
if (Number.isNaN(since)) {
  console.error("Use --since YYYY-MM-DD");
  process.exit(1);
}

interface Row {
  id: number;
  email_verified_at: number | null;
  reminder_enabled: number;
  sub_status: string | null;
}

const users = db.prepare("SELECT id, email_verified_at, reminder_enabled, sub_status FROM users WHERE created_at >= ?").all(since) as unknown as Row[];
const ids = new Set(users.map((u) => u.id));

const planDays = new Map<number, Set<string>>(); // user -> distinct days they made an AI plan
for (const r of db.prepare("SELECT user_id, day FROM usage WHERE kind = 'plan'").all() as { user_id: number; day: string }[]) {
  if (!ids.has(r.user_id)) continue;
  if (!planDays.has(r.user_id)) planDays.set(r.user_id, new Set());
  planDays.get(r.user_id)!.add(r.day);
}

const doneDays = new Map<number, Set<string>>(); // user -> distinct days they finished a task (the streak days)
for (const r of db.prepare("SELECT user_id, json FROM state").all() as { user_id: number; json: string }[]) {
  if (!ids.has(r.user_id)) continue;
  try {
    const days = (JSON.parse(r.json) as { days?: unknown }).days;
    if (Array.isArray(days)) doneDays.set(r.user_id, new Set(days.filter((d): d is string => typeof d === "string")));
  } catch {
    /* ignore unreadable state */
  }
}

const n = users.length;
const count = (pred: (u: Row) => boolean) => users.filter(pred).length;
const steps: [string, number][] = [
  ["Signed up", n],
  ["Confirmed email", count((u) => u.email_verified_at !== null)],
  ["Made at least one plan", count((u) => (planDays.get(u.id)?.size ?? 0) >= 1)],
  ["Finished at least one task", count((u) => (doneDays.get(u.id)?.size ?? 0) >= 1)],
  ["Planned on 2+ different days", count((u) => (planDays.get(u.id)?.size ?? 0) >= 2)],
  ["Finished tasks on 2+ different days", count((u) => (doneDays.get(u.id)?.size ?? 0) >= 2)],
  ["Finished tasks on 3+ different days", count((u) => (doneDays.get(u.id)?.size ?? 0) >= 3)],
  ["Turned on daily reminders", count((u) => u.reminder_enabled === 1)],
  ["Upgraded to Pro", count((u) => u.sub_status === "active" || u.sub_status === "trialing")],
];

const pct = (x: number) => (n ? `${Math.round((x / n) * 100)}%` : "–");
const width = Math.max(...steps.map(([l]) => l.length));
console.log(`\nFocusDay funnel${since ? ` (accounts created since ${process.argv[sinceArg + 1]})` : ""}\n`);
for (const [label, v] of steps) console.log(`${label.padEnd(width)}  ${String(v).padStart(4)}  ${pct(v).padStart(4)}`);
console.log("\nPercentages are of everyone who signed up. Small numbers are directional, not proof.\n");
