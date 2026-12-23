import type { Plan, PlanRequest, UnstickRequest } from "../shared/types";

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || "Something went wrong.");
  return data as T;
}

export const requestPlan = (req: PlanRequest) => post<Plan>("/api/plan", req);
export const requestUnstick = (req: UnstickRequest) =>
  post<{ steps: string[] }>("/api/unstick", req).then((r) => r.steps);
