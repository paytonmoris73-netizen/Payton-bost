import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makePlan, unstick } from "./planner.js";
import { db, isPro, type User } from "./db.js";
import {
  DUMMY_HASH,
  consumeResetToken,
  createResetToken,
  createVerifyToken,
  markVerified,
  endSession,
  hashPassword,
  purgeExpired,
  rateLimit,
  requireUser,
  requireVerified,
  revokeAllSessions,
  startSession,
  userFromRequest,
  verifyEmailToken,
  verifyPassword,
} from "./auth.js";
import { LIMITS, consume, refund, used } from "./usage.js";
import { mailEnabled, sendResetEmail, sendVerificationEmail, verificationRequired } from "./mail.js";
import { ensureUnsubToken, localParts, parseTime, startReminderScheduler, validTimezone } from "./reminders.js";
import {
  appUrl,
  billingEnabled,
  createCheckoutUrl,
  createPortalUrl,
  getPriceLabel,
  handleStripeEvent,
  stripe,
  webhookSecret,
} from "./billing.js";
import type { Energy, PlanRequest, UnstickRequest } from "../shared/types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8788;
const isProd = process.env.NODE_ENV === "production";

const app = express();
if (isProd) app.set("trust proxy", 1);

// Stripe needs the exact raw bytes to verify its signature, so this route comes BEFORE express.json().
app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), (req, res) => {
  if (!stripe || !webhookSecret) {
    res.status(503).send("Webhook not configured.");
    return;
  }
  try {
    const event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"] as string, webhookSecret);
    handleStripeEvent(event);
    res.json({ received: true });
  } catch (err) {
    console.error("Stripe webhook rejected:", err instanceof Error ? err.message : err);
    res.status(400).send("Invalid webhook.");
  }
});

app.use(express.json({ limit: "200kb" }));

// ---------- helpers ----------
const verified = requireVerified(verificationRequired);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function publicUser(u: User) {
  return {
    email: u.email,
    pro: isPro(u),
    hasBilling: Boolean(u.stripe_customer_id),
    verified: Boolean(u.email_verified_at),
    reminders: {
      enabled: Boolean(u.reminder_enabled),
      time: u.reminder_time ?? "08:00",
      timezone: u.timezone ?? "UTC",
      configured: u.reminder_time !== null,
    },
  };
}

function limitsFor(u: User) {
  const tier = isPro(u) ? "pro" : "free";
  return {
    plan: { used: used(u.id, "plan"), max: LIMITS[tier].plan },
    unstick: { used: used(u.id, "unstick"), max: LIMITS[tier].unstick },
  };
}

// ---------- auth ----------
const authLimit = rateLimit(15, 15 * 60 * 1000);

app.post("/api/auth/signup", authLimit, async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!EMAIL_RE.test(email) || email.length > 254) {
    res.status(400).json({ error: "Enter a valid email address." });
    return;
  }
  if (password.length < 8 || password.length > 200) {
    res.status(400).json({ error: "Password must be at least 8 characters." });
    return;
  }
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) {
    res.status(409).json({ error: "An account with that email already exists. Try signing in." });
    return;
  }
  const hash = await hashPassword(password);
  try {
    const r = db
      .prepare("INSERT INTO users (email, pass_hash, created_at) VALUES (?, ?, ?)")
      .run(email, hash, Date.now());
    const userId = Number(r.lastInsertRowid);
    startSession(res, userId);
    res.json({ ok: true });
    const token = createVerifyToken(userId, email);
    if (token) void sendVerificationEmail(email, `${appUrl}/?verify=${token}`);
  } catch {
    // Lost a race with a concurrent signup for the same email.
    res.status(409).json({ error: "An account with that email already exists. Try signing in." });
  }
});

app.post("/api/auth/login", authLimit, async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as User | undefined;
  // Always run a hash comparison so timing doesn't reveal whether the email exists.
  const ok = await verifyPassword(password.slice(0, 200), user?.pass_hash ?? DUMMY_HASH);
  if (!user || !ok) {
    res.status(401).json({ error: "Incorrect email or password." });
    return;
  }
  startSession(res, user.id);
  res.json({ ok: true });
});

// Password reset. The response never reveals whether the email has an account.
app.post("/api/auth/forgot", rateLimit(5, 15 * 60 * 1000), (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  res.json({ ok: true });
  if (!EMAIL_RE.test(email) || email.length > 254) return;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as User | undefined;
  if (!user) return;
  const token = createResetToken(user.id, email);
  if (token) void sendResetEmail(email, `${appUrl}/?reset=${token}`);
});

app.post("/api/auth/reset", authLimit, async (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  // Check the password first so a too-short typo doesn't use up the one-time link.
  if (password.length < 8 || password.length > 200) {
    res.status(400).json({ error: "Password must be at least 8 characters." });
    return;
  }
  const userId = token ? consumeResetToken(token) : null;
  if (userId === null) {
    res.status(400).json({ error: "This reset link is invalid or has expired. Request a new one." });
    return;
  }
  db.prepare("UPDATE users SET pass_hash = ? WHERE id = ?").run(await hashPassword(password), userId);
  markVerified(userId); // they just proved they control this inbox
  revokeAllSessions(userId); // sign out every device, including anyone who had access before
  startSession(res, userId);
  res.json({ ok: true });
});

// Email verification. Opening the link verifies the address but does NOT sign anyone in, so it is
// harmless if a mail scanner pre-fetches it.
app.post("/api/auth/verify", authLimit, (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  if (!token || !verifyEmailToken(token)) {
    res.status(400).json({ error: "This confirmation link is invalid or has expired." });
    return;
  }
  res.json({ ok: true });
});

app.post("/api/auth/resend-verification", rateLimit(5, 15 * 60 * 1000), requireUser, (_req, res) => {
  const user = res.locals.user as User;
  if (user.email_verified_at) {
    res.json({ ok: true, alreadyVerified: true });
    return;
  }
  const token = createVerifyToken(user.id, user.email);
  if (!token) {
    res.status(429).json({ error: "We just sent one. Please wait a minute before requesting another." });
    return;
  }
  void sendVerificationEmail(user.email, `${appUrl}/?verify=${token}`);
  res.json({ ok: true });
});

app.post("/api/auth/logout", (req, res) => {
  endSession(req, res);
  res.json({ ok: true });
});

app.get("/api/me", async (req, res) => {
  const user = userFromRequest(req);
  const demo = !process.env.ANTHROPIC_API_KEY;
  const billing = { enabled: billingEnabled, price: billingEnabled ? await getPriceLabel() : null };
  if (!user) {
    res.json({ user: null, demo, billing, tiers: LIMITS });
    return;
  }
  res.json({ user: publicUser(user), limits: limitsFor(user), demo, billing, verificationRequired, mailEnabled, tiers: LIMITS });
});

// ---------- synced state (plan + streak days) ----------
app.get("/api/state", requireUser, (_req, res) => {
  const user = res.locals.user as User;
  const row = db.prepare("SELECT json FROM state WHERE user_id = ?").get(user.id) as { json: string } | undefined;
  res.json(row ? JSON.parse(row.json) : { plan: null, days: [] });
});

app.put("/api/state", requireUser, (req, res) => {
  const user = res.locals.user as User;
  const { plan, days, resetAt } = (req.body ?? {}) as { plan?: unknown; days?: unknown; resetAt?: unknown };
  const planOk =
    plan === null ||
    (typeof plan === "object" && plan !== null && Array.isArray((plan as { tasks?: unknown }).tasks) &&
      (plan as { tasks: unknown[] }).tasks.length <= 20);
  const daysOk =
    Array.isArray(days) && days.length <= 400 && days.every((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d));
  const resetOk = resetAt === undefined || (typeof resetAt === "number" && Number.isFinite(resetAt));
  if (!planOk || !daysOk || !resetOk) {
    res.status(400).json({ error: "Invalid state." });
    return;
  }
  db.prepare(
    `INSERT INTO state (user_id, json, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at`,
  ).run(user.id, JSON.stringify({ plan, days, resetAt: resetAt ?? 0 }), Date.now());
  res.json({ ok: true });
});

// ---------- daily reminders ----------
app.put("/api/reminders", requireUser, verified, (req, res) => {
  const user = res.locals.user as User;
  const { enabled, time, timezone } = (req.body ?? {}) as { enabled?: unknown; time?: unknown; timezone?: unknown };
  if (typeof enabled !== "boolean" || parseTime(time) === null || !validTimezone(timezone)) {
    res.status(400).json({ error: "Choose a valid time." });
    return;
  }
  // If today's reminder time has already passed, the first one is tomorrow (never "instantly" on save).
  const now = localParts(new Date(), timezone);
  const lastSent = now.minutes >= parseTime(time)! ? now.date : null;
  db.prepare(
    "UPDATE users SET reminder_enabled = ?, reminder_time = ?, timezone = ?, reminder_last_sent = ? WHERE id = ?",
  ).run(enabled ? 1 : 0, time as string, timezone, lastSent, user.id);
  if (enabled) ensureUnsubToken(user.id);
  res.json({ ok: true });
});

// One-click unsubscribe from the emailed link; works without being signed in.
app.post("/api/reminders/unsubscribe", authLimit, (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  const r = token ? db.prepare("UPDATE users SET reminder_enabled = 0 WHERE unsub_token = ?").run(token) : { changes: 0 };
  if (!Number(r.changes)) {
    res.status(400).json({ error: "This unsubscribe link isn't valid." });
    return;
  }
  res.json({ ok: true });
});

// ---------- your data: download and delete ----------
app.get("/api/account/export", requireUser, (_req, res) => {
  const user = res.locals.user as User;
  const state = db.prepare("SELECT json FROM state WHERE user_id = ?").get(user.id) as { json: string } | undefined;
  const usage = db.prepare("SELECT day, kind, n AS count FROM usage WHERE user_id = ? ORDER BY day").all(user.id);
  const saved = state ? JSON.parse(state.json) : { plan: null, days: [] };
  res.setHeader("Content-Disposition", 'attachment; filename="focusday-data.json"');
  res.json({
    exportedAt: new Date().toISOString(),
    account: {
      email: user.email,
      emailConfirmed: Boolean(user.email_verified_at),
      subscription: isPro(user) ? "pro" : "free",
      reminders: {
        enabled: Boolean(user.reminder_enabled),
        time: user.reminder_time,
        timezone: user.timezone,
      },
    },
    plan: saved.plan ?? null,
    streakDays: saved.days ?? [],
    dailyUsage: usage,
  });
});

// Permanently deletes the account and everything tied to it. Needs the password (a stolen session
// alone can't wipe an account) and cancels any subscription first so nobody is billed afterwards.
app.delete("/api/account", authLimit, requireUser, async (req, res) => {
  const user = res.locals.user as User;
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!(await verifyPassword(password.slice(0, 200), user.pass_hash))) {
    res.status(401).json({ error: "Incorrect password." });
    return;
  }
  if (stripe && user.stripe_customer_id) {
    try {
      const subs = await stripe.subscriptions.list({ customer: user.stripe_customer_id, status: "all", limit: 100 });
      for (const sub of subs.data) {
        if (["active", "trialing", "past_due", "unpaid", "incomplete"].includes(sub.status)) {
          await stripe.subscriptions.cancel(sub.id);
        }
      }
    } catch (err) {
      // Never delete the account while a subscription might still be billing.
      console.error("Could not cancel subscription during account deletion:", err instanceof Error ? err.message : err);
      res.status(502).json({
        error: "We couldn't cancel your subscription, so your account wasn't deleted. Cancel it under Billing, then try again.",
      });
      return;
    }
  }
  db.prepare("DELETE FROM users WHERE id = ?").run(user.id); // cascades to sessions, usage, state, tokens
  endSession(req, res);
  res.json({ ok: true });
});

// ---------- AI endpoints (account + daily quota) ----------
function quotaExceeded(res: express.Response, user: User, what: string) {
  const pro = isPro(user);
  res.status(402).json({
    upgrade: !pro,
    error: pro
      ? `You've reached today's ${what} limit. It resets tomorrow.`
      : `You've used today's free ${what}. Upgrade to Pro for more.`,
  });
}

app.post("/api/plan", requireUser, verified, async (req, res) => {
  const user = res.locals.user as User;
  const body = (req.body ?? {}) as Partial<PlanRequest>;
  const dump = typeof body.dump === "string" ? body.dump.trim().slice(0, 6000) : "";
  const hours = Math.min(12, Math.max(1, Number(body.hours) || 4));
  const energy: Energy = body.energy === "low" || body.energy === "high" ? body.energy : "ok";
  if (!dump) {
    res.status(400).json({ error: "Write down what's on your mind first." });
    return;
  }
  if (!consume(user.id, "plan", isPro(user))) return quotaExceeded(res, user, "plan");
  try {
    res.json(await makePlan({ dump, hours, energy }));
  } catch (err) {
    refund(user.id, "plan");
    console.error(err);
    res.status(502).json({ error: "Couldn't build your plan. You weren't charged a use — please try again." });
  }
});

app.post("/api/unstick", requireUser, verified, async (req, res) => {
  const user = res.locals.user as User;
  const body = (req.body ?? {}) as Partial<UnstickRequest>;
  const title = typeof body.title === "string" ? body.title.slice(0, 200) : "";
  const firstStep = typeof body.firstStep === "string" ? body.firstStep.slice(0, 300) : "";
  if (!title) {
    res.status(400).json({ error: "title is required." });
    return;
  }
  if (!consume(user.id, "unstick", isPro(user))) return quotaExceeded(res, user, "“I'm stuck” help");
  try {
    res.json({ steps: await unstick({ title, firstStep }) });
  } catch (err) {
    refund(user.id, "unstick");
    console.error(err);
    res.status(502).json({ error: "Couldn't break that down. Try again." });
  }
});

// ---------- billing ----------
app.post("/api/billing/checkout", requireUser, verified, async (_req, res) => {
  const user = res.locals.user as User;
  if (!billingEnabled) {
    res.status(503).json({ error: "Payments aren't set up yet." });
    return;
  }
  if (isPro(user)) {
    res.status(409).json({ error: "You're already on Pro." });
    return;
  }
  try {
    res.json({ url: await createCheckoutUrl(user) });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: "Couldn't start checkout. Please try again." });
  }
});

app.post("/api/billing/portal", requireUser, async (_req, res) => {
  const user = res.locals.user as User;
  if (!billingEnabled || !user.stripe_customer_id) {
    res.status(400).json({ error: "No billing account found." });
    return;
  }
  try {
    res.json({ url: await createPortalUrl(user) });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: "Couldn't open billing. Please try again." });
  }
});

setInterval(purgeExpired, 60 * 60 * 1000).unref();
startReminderScheduler();

if (isProd) {
  const clientDist = path.join(__dirname, "..", "dist", "client");
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.listen(PORT, () => console.log(`FocusDay listening on http://localhost:${PORT}`));
