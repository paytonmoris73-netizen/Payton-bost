# FocusDay

An AI day-planner for people with ADHD. Dump everything in your head, and FocusDay
turns it into a **realistic** plan for today — then walks you through it one task at a time.

## What makes it different from a to-do list

- **Realistic by design** — estimates are padded (people with ADHD underestimate), and
  the plan never fills more than ~70% of your available time.
- **Energy-aware** — low-energy days get fewer, gentler tasks.
- **Tiny first step** for every task, so starting is cheap.
- **"I'm stuck"** button breaks the current task into 3–5 micro-steps.
- **Nothing is dropped** — what doesn't fit goes to "Parked", with no guilt.
- Focus mode: one task, one timer, and a no-shame streak.

## Landing page

Signed-out visitors see a marketing page (`src/components/Landing.tsx`): hero with an example plan, how it
works, features, pricing and FAQ. "Start free" / "Sign in" open the auth form. The pricing section reads
the real daily limits and the real Stripe price from `/api/me`, so it can't drift from what the server
enforces. There are deliberately no testimonials or user counts: add real ones once you have them.
The FAQ says FocusDay is not medical advice; keep that, and don't add medical claims.

## Accounts & payments

- **Accounts:** email + password (scrypt-hashed), httpOnly session cookie, rate-limited login.
  Your plan and streak sync across devices (newest edit wins; "start over" propagates too).
- **Password reset:** "Forgot password?" emails a one-time link (valid 1 hour, stored hashed, replaced by
  any newer request). Using it signs out every other device. The response is identical whether or not
  the email has an account, and requests are throttled per IP and per email. Configure `SMTP_URL` and
  `MAIL_FROM`; in development without SMTP the link is printed to the server console.
- **Email verification:** signup emails a one-time link (24 hours, stored hashed). Until it's confirmed, an
  account can sign in and sync but can't generate plans, use "I'm stuck", or check out, which stops
  fake-address free-plan farming. The page unlocks by itself once the link is opened (even on another
  device), and a completed password reset also verifies the address. Enforcement turns on automatically
  when `SMTP_URL` is set; override with `REQUIRE_EMAIL_VERIFICATION=1|0`.
- **Daily reminders (opt-in):** a user picks a time; the server emails a nudge at that time in *their* time
  zone (detected from the browser). It runs in-process every minute (`server/reminders.ts`), so run a single
  server instance. Rules: at most one per local day; skipped if they've already planned that day; a reminder
  more than 3 hours late (e.g. after downtime) is dropped; saving a time that has already passed today means
  the first one is tomorrow; only verified addresses are emailed. Every email has an unsubscribe link and a
  `List-Unsubscribe` header, and a one-time in-app nudge offers reminders after the first plan. A reminder is
  marked sent *before* delivery, so a crash can miss one but never double-sends.
- **Free vs Pro:** free = 1 AI plan and 3 "I'm stuck" per day; Pro = 20 plans and 100 "I'm stuck"
  per day. Limits live in `server/usage.ts`. Failed AI calls are refunded.
- **Payments:** Stripe Checkout to subscribe, Stripe's customer portal to manage/cancel.
  The signed webhook (`/api/stripe/webhook`) is the single source of truth for who is Pro.
  If the Stripe variables are unset, the app works fully on the free tier and hides upgrade buttons.
- **Data:** SQLite via Node's built-in `node:sqlite` (**Node 22.5+**). The file lives in `DATA_DIR`.

### Turning payments on (test mode first)

1. In Stripe, create a product with a recurring price; put its `price_...` id in `STRIPE_PRICE_ID`.
2. Put your test secret key in `STRIPE_SECRET_KEY`.
3. Locally: `stripe listen --forward-to localhost:8788/api/stripe/webhook`, and put the
   printed `whsec_...` in `STRIPE_WEBHOOK_SECRET`.
4. Subscribe with Stripe's test card `4242 4242 4242 4242`. You should flip to Pro within seconds.

### Before charging real money

Add a privacy policy and terms (the landing footer has no links to them yet), set `SMTP_URL` so password resets and verification can be delivered (and check the emails don't land in spam: set up SPF/DKIM with your provider),
run behind HTTPS with `NODE_ENV=production` and a persistent `DATA_DIR`, and back the database up.

## Run it

```bash
cd focusday
npm install
cp .env.example .env     # optional: add ANTHROPIC_API_KEY for AI planning
npm run dev              # http://localhost:5174
```

Without an API key the app runs in **demo mode** with a simple built-in planner. You still need to
create an account (stored locally in `./data`).

## Layout

```
server/planner.ts   Claude prompts + JSON parsing + demo fallback
server/index.ts     Routes: auth, /api/plan, /api/unstick, /api/state, billing, Stripe webhook
server/db.ts        SQLite schema (users, sessions, usage, state)
server/auth.ts      Password hashing, sessions, rate limiting
server/usage.ts     Daily free/Pro quotas
server/billing.ts   Stripe Checkout, portal, webhook handling
shared/types.ts     Types shared by client and server
src/                React UI (BrainDump -> PlanView -> FocusMode), localStorage persistence
```

## Next steps toward a paid product

Changing your email address, web-push reminders, recurring tasks,
calendar import, history and insights.
