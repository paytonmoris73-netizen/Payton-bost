import type { Plan, PlanRequest, UnstickRequest } from "../shared/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public upgrade = false,
    public verify = false,
  ) {
    super(message);
  }
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = data as { error?: string; upgrade?: boolean; verify?: boolean };
    throw new ApiError(d.error || "Something went wrong.", res.status, Boolean(d.upgrade), Boolean(d.verify));
  }
  return data as T;
}

export interface Me {
  user: {
    email: string;
    pro: boolean;
    hasBilling: boolean;
    verified: boolean;
    reminders: { enabled: boolean; time: string; timezone: string; configured: boolean };
  } | null;
  /** False when the server has no SMTP, so email features can't work. */
  mailEnabled?: boolean;
  /** When true, unverified accounts can't use AI features or check out. */
  verificationRequired?: boolean;
  limits?: { plan: { used: number; max: number }; unstick: { used: number; max: number } };
  /** Daily limits per tier, straight from the server so the page can't drift out of date. */
  tiers?: { free: { plan: number; unstick: number }; pro: { plan: number; unstick: number } };
  demo: boolean;
  billing: { enabled: boolean; price: string | null };
}

export interface SyncState {
  plan: Plan | null;
  days: string[];
  /** ms timestamp of the last "start over", so a reset on one device reaches the others. */
  resetAt?: number;
}

export const getMe = () => call<Me>("GET", "/api/me");
export const signup = (email: string, password: string) => call<{ ok: true }>("POST", "/api/auth/signup", { email, password });
export const login = (email: string, password: string) => call<{ ok: true }>("POST", "/api/auth/login", { email, password });
export const forgotPassword = (email: string) => call<{ ok: true }>("POST", "/api/auth/forgot", { email });
export const resetPassword = (token: string, password: string) =>
  call<{ ok: true }>("POST", "/api/auth/reset", { token, password });
export const verifyEmail = (token: string) => call<{ ok: true }>("POST", "/api/auth/verify", { token });
export const resendVerification = () => call<{ ok: true }>("POST", "/api/auth/resend-verification");
export const saveReminders = (r: { enabled: boolean; time: string; timezone: string }) =>
  call<{ ok: true }>("PUT", "/api/reminders", r);
export const unsubscribeReminders = (token: string) => call<{ ok: true }>("POST", "/api/reminders/unsubscribe", { token });
export const deleteAccount = (password: string) => call<{ ok: true }>("DELETE", "/api/account", { password });
export const logout = () => call<{ ok: true }>("POST", "/api/auth/logout");
export const getState = () => call<SyncState>("GET", "/api/state");
export const putState = (s: SyncState) => call<{ ok: true }>("PUT", "/api/state", s);
export const requestPlan = (req: PlanRequest) => call<Plan>("POST", "/api/plan", req);
export const requestUnstick = (req: UnstickRequest) =>
  call<{ steps: string[] }>("POST", "/api/unstick", req).then((r) => r.steps);
export const startCheckout = () => call<{ url: string }>("POST", "/api/billing/checkout").then((r) => r.url);
export const openPortal = () => call<{ url: string }>("POST", "/api/billing/portal").then((r) => r.url);
