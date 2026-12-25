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

## Testing with real users

See [`docs/USER_TESTING.md`](docs/USER_TESTING.md): a three-week plan (recruiting, pass/fail bars set in advance,
a 45-minute session script, a 7-day at-home phase, and a real payment offer). `npm run metrics` prints an aggregate
funnel (sign-ups, first plan, finished tasks on 2+/3+ days, reminders, Pro) straight from your database: counts only,
no emails or plan text, no tracking scripts.

## Privacy, terms and your data

- `/privacy` and `/terms` are public pages (`src/legal/LegalPage.tsx`), linked from the landing footer, the
  sign-up form, the app footer and Settings. Each starts with a plain-English summary.
- The text is written from what the code actually does (what is stored, who receives data, retention). **If you
  change how data is handled (add analytics, a new provider, longer retention), update the policy in the same change.**
- Fill in the operator details at **build time** with `VITE_OPERATOR_NAME`, `VITE_CONTACT_EMAIL`,
  `VITE_GOVERNING_LAW`, `VITE_EMAIL_PROVIDER` and `VITE_HOSTING_PROVIDER` (see `.env.example`). Until all five are
  set, both pages show a visible **"Draft: not ready to publish"** banner with yellow placeholders.
- **Settings → Your data**: *Download my data* (JSON of the account, plan, streak and usage) and *Delete my account*
  (needs the password; cancels any Pro subscription first and refuses to delete if Stripe can't be reached, so nobody
  is billed after deleting; removes the account and everything tied to it from the database).

### Before launch: have a lawyer review these, and decide

These documents are a good-faith draft, **not legal advice**. A qualified lawyer should review them for your
country, and you should confirm each of these choices is really yours:

- Refund policy (drafted as "non-refundable unless the law requires otherwise").
- Liability cap (drafted as the greater of 12 months of fees or USD 50) and governing law.
- Minimum age (drafted as 16; change `MIN_AGE` in `src/legal/config.ts`).
- The statements "we don't sell your data" and "no analytics or advertising trackers" (true today).
- How long deleted data lingers in backups, and where your hosting provider stores data.
- Whether Anthropic's data handling (see its policy) fits what you promise users, and whether you want to name
  the AI provider's terms more specifically.
- Whether you need extras for your market (e.g. a cookie banner if you add analytics, a DPA, a representative in the EU/UK).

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

Complete and legally review the privacy policy and terms (see above), set `SMTP_URL` so password resets and verification can be delivered (and check the emails don't land in spam: set up SPF/DKIM with your provider),
run behind HTTPS with `NODE_ENV=production` and a persistent `DATA_DIR`, and back the database up.

## Run it

```bash
cd focusday
npm install
cp .env.example .env     # optional: add ANTHROPIC_API_KEY for AI planning
npm run dev              # http://localhost:5174
```

Without an API key the app runs in **demo mode** with a simple built-in planner.

To check real AI plans before testers see them, set `ANTHROPIC_API_KEY` and run `npm run check:ai`
(`server/ai-check.ts`): 12 varied brain-dumps and 3 "I'm stuck" requests, checked against the planner's rules, with
every plan printed so you can read it. You still need to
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
