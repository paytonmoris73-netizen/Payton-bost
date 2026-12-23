import type { Plan } from "../shared/types";

const PLAN_KEY = "focusday.plan";
const DAYS_KEY = "focusday.days";

const fmt = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const todayStr = () => fmt(new Date());

export function loadPlan(): Plan | null {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (!raw) return null;
    const plan = JSON.parse(raw) as Plan;
    // A plan from a previous day is stale: start fresh.
    return plan.date === todayStr() ? plan : null;
  } catch {
    return null;
  }
}

export function savePlan(plan: Plan | null) {
  if (plan) localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
  else localStorage.removeItem(PLAN_KEY);
}

/** Days on which the user finished at least one task. */
export function loadDays(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(DAYS_KEY) || "[]");
    return Array.isArray(v) ? (v as string[]) : [];
  } catch {
    return [];
  }
}

export function saveDays(days: Iterable<string>) {
  localStorage.setItem(DAYS_KEY, JSON.stringify([...new Set(days)].sort().slice(-400)));
}

export function markDayActive() {
  saveDays([...loadDays(), todayStr()]);
}

/** Consecutive active days ending today (or yesterday, so an unfinished today doesn't zero it). */
export function currentStreak(): number {
  const days = new Set(loadDays());
  const d = new Date();
  if (!days.has(fmt(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(fmt(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** On sign-out, don't leave one person's data on a shared device. */
export function clearLocal() {
  localStorage.removeItem(PLAN_KEY);
  localStorage.removeItem(DAYS_KEY);
}
