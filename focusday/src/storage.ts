import type { Plan } from "../shared/types";

const PLAN_KEY = "focusday.plan";
const DAYS_KEY = "focusday.days";

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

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
function loadDays(): string[] {
  try {
    return JSON.parse(localStorage.getItem(DAYS_KEY) || "[]") as string[];
  } catch {
    return [];
  }
}

export function markDayActive() {
  const days = new Set(loadDays());
  days.add(todayStr());
  localStorage.setItem(DAYS_KEY, JSON.stringify([...days].sort().slice(-400)));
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

function fmt(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
