import type { NextFunction, Request, Response } from "express";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

/**
 * Server-side sign-in check. The browser sends its Supabase access token as
 * `Authorization: Bearer <token>`; we ask Supabase to verify it. Nothing the
 * client claims about who it is gets trusted.
 *
 * LOCAL DEV MODE: when SUPABASE_URL is not set, auth is off and every request is
 * treated as a single clearly-named local user. Production refuses to start
 * without Supabase configured (see `assertAuthConfigured`).
 */
const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;

export const authEnabled = Boolean(url && anonKey);

export const LOCAL_DEV_USER = { id: "local-dev-user", email: "local@dev.invalid" } as const;

export interface AuthedRequest extends Request {
  user?: { id: string; email?: string };
  /** A Supabase client acting as the signed-in user, so row-level security applies. Null in local dev mode. */
  db?: SupabaseClient | null;
}

export function assertAuthConfigured() {
  if (process.env.NODE_ENV === "production" && !authEnabled) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set in production. Local dev mode is not allowed.");
  }
  if (!authEnabled) {
    console.warn("[auth] LOCAL DEV MODE: Supabase is not configured, so API routes are NOT protected.");
  }
}

export async function requireUser(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!authEnabled) {
    req.user = { ...LOCAL_DEV_USER };
    req.db = null;
    next();
    return;
  }
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }
  const db = createClient(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await db.auth.getUser(token);
  const user: User | null = data.user;
  if (error || !user) {
    res.status(401).json({ error: "Your session is invalid or expired. Please sign in again." });
    return;
  }
  req.user = { id: user.id, email: user.email };
  req.db = db;
  next();
}
