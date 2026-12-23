import crypto from "node:crypto";
import { promisify } from "node:util";
import type { NextFunction, Request, Response } from "express";
import { db, type User } from "./db.js";

const scrypt = promisify(crypto.scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

const COOKIE = "fd_session";
const SESSION_MS = 30 * 24 * 3600 * 1000;
const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export async function hashPassword(pw: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const [alg, saltHex, hashHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(pw, Buffer.from(saltHex, "hex"), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

// Used to keep login timing the same whether or not the email exists.
export const DUMMY_HASH = await hashPassword("not-a-real-password");

function readCookie(req: Request, name: string): string | null {
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function startSession(res: Response, userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    sha256(token),
    userId,
    Date.now() + SESSION_MS,
  );
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}${secure}`,
  );
}

export function endSession(req: Request, res: Response) {
  const token = readCookie(req, COOKIE);
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
  res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
}

export function userFromRequest(req: Request): User | null {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(sha256(token), Date.now()) as User | undefined;
  return row ?? null;
}

export function requireVerified(verificationRequired: boolean) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user as User | undefined;
    if (verificationRequired && user && !user.email_verified_at) {
      res.status(403).json({ error: "Please confirm your email address first.", verify: true });
      return;
    }
    next();
  };
}

export function requireUser(req: Request, res: Response, next: NextFunction) {
  const user = userFromRequest(req);
  if (!user) {
    res.status(401).json({ error: "Please sign in." });
    return;
  }
  res.locals.user = user;
  next();
}

// Tiny in-memory rate limiter for auth endpoints (per IP + path).
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.path}:${req.ip}`;
    const now = Date.now();
    const h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
    else if (++h.n > max) {
      res.status(429).json({ error: "Too many attempts. Please wait a few minutes and try again." });
      return;
    }
    next();
  };
}

// ---------- password reset ----------
const RESET_MS = 60 * 60 * 1000;
const lastResetRequest = new Map<string, number>(); // email -> ms, to stop mail-bombing one inbox

/** Returns a fresh reset token, or null if one was requested for this email in the last minute. */
export function createResetToken(userId: number, email: string): string | null {
  const now = Date.now();
  if ((lastResetRequest.get(email) ?? 0) > now - 60_000) return null;
  lastResetRequest.set(email, now);
  const token = crypto.randomBytes(32).toString("base64url");
  // One active reset per user: a new request replaces the old link.
  db.prepare("DELETE FROM password_resets WHERE user_id = ?").run(userId);
  db.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    sha256(token),
    userId,
    now + RESET_MS,
  );
  return token;
}

/** Consumes the token and returns its user id, or null if it's unknown, used or expired. */
export function consumeResetToken(token: string): number | null {
  const hash = sha256(token);
  const row = db.prepare("SELECT user_id, expires_at FROM password_resets WHERE token_hash = ?").get(hash) as
    | { user_id: number; expires_at: number }
    | undefined;
  if (!row) return null;
  db.prepare("DELETE FROM password_resets WHERE token_hash = ?").run(hash); // single use, even if expired
  return row.expires_at > Date.now() ? row.user_id : null;
}

// ---------- email verification ----------
const VERIFY_MS = 24 * 60 * 60 * 1000;
const lastVerifyRequest = new Map<number, number>(); // userId -> ms

/** Returns a fresh verification token, or null if one was issued for this user in the last minute. */
export function createVerifyToken(userId: number, email: string): string | null {
  const now = Date.now();
  if ((lastVerifyRequest.get(userId) ?? 0) > now - 60_000) return null;
  lastVerifyRequest.set(userId, now);
  const token = crypto.randomBytes(32).toString("base64url");
  db.prepare("DELETE FROM email_verifications WHERE user_id = ?").run(userId); // newest link wins
  db.prepare("INSERT INTO email_verifications (token_hash, user_id, email, expires_at) VALUES (?, ?, ?, ?)").run(
    sha256(token),
    userId,
    email,
    now + VERIFY_MS,
  );
  return token;
}

/** Consumes the token and marks the address verified. Returns false if unknown, used or expired. */
export function verifyEmailToken(token: string): boolean {
  const hash = sha256(token);
  const row = db.prepare("SELECT user_id, email, expires_at FROM email_verifications WHERE token_hash = ?").get(hash) as
    | { user_id: number; email: string; expires_at: number }
    | undefined;
  if (!row) return false;
  db.prepare("DELETE FROM email_verifications WHERE token_hash = ?").run(hash); // single use
  if (row.expires_at <= Date.now()) return false;
  // Only counts if the account still has the address the link was sent to.
  const r = db
    .prepare("UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ? AND email = ?")
    .run(Date.now(), row.user_id, row.email);
  return Number(r.changes) > 0;
}

/** Having read the emailed reset link proves control of the inbox, so it also verifies the address. */
export function markVerified(userId: number) {
  db.prepare("UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?").run(Date.now(), userId);
}

export function revokeAllSessions(userId: number) {
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

export function purgeExpired() {
  const now = Date.now();
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);
  db.prepare("DELETE FROM password_resets WHERE expires_at < ?").run(now);
  db.prepare("DELETE FROM email_verifications WHERE expires_at < ?").run(now);
  for (const [k, t] of lastResetRequest) if (t < now - 60_000) lastResetRequest.delete(k);
  for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
}
