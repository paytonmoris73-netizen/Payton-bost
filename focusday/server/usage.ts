import { db } from "./db.js";

export type Kind = "plan" | "unstick";

export const LIMITS = {
  free: { plan: 1, unstick: 3 },
  pro: { plan: 20, unstick: 100 },
} as const;

const today = () => new Date().toISOString().slice(0, 10); // UTC day

export function used(userId: number, kind: Kind): number {
  const row = db
    .prepare("SELECT n FROM usage WHERE user_id = ? AND day = ? AND kind = ?")
    .get(userId, today(), kind) as { n: number } | undefined;
  return row?.n ?? 0;
}

/** Reserves one use. SQLite access here is synchronous, so there is no race. */
export function consume(userId: number, kind: Kind, pro: boolean): boolean {
  const max = LIMITS[pro ? "pro" : "free"][kind];
  if (used(userId, kind) >= max) return false;
  db.prepare(
    `INSERT INTO usage (user_id, day, kind, n) VALUES (?, ?, ?, 1)
     ON CONFLICT (user_id, day, kind) DO UPDATE SET n = n + 1`,
  ).run(userId, today(), kind);
  return true;
}

/** Give a use back, e.g. when the AI call failed through no fault of the user. */
export function refund(userId: number, kind: Kind) {
  db.prepare("UPDATE usage SET n = MAX(0, n - 1) WHERE user_id = ? AND day = ? AND kind = ?").run(
    userId,
    today(),
    kind,
  );
}
