# Lunor

**Train. Track. Improve.** A mobile-first workout app with a quiet, editorial dark design: guided workouts, nutrition tracking, progress analytics and leaderboards.

## Features

- **Workouts** — 8 built-in workouts (Strength / Cardio / Mobility), plus a **workout builder** to create, save and delete your own from a 30+ exercise library (or type your own)
- **Guided sessions** — set-by-set flow, countdown timers for timed exercises, rest timers (+15s / skip), pause, live progress, screen stays awake, timers stay accurate when the phone throttles the page. Log the weight per set (prefilled from last time); beating a previous best shows a **personal record** banner
- **Home** — today's planned workout (weekly rotation), calories burned, active minutes, daily goal, streak, recent activity
- **Nutrition** — calorie ring, protein/carb/fat tracking, quick-add presets and custom meals, plus a daily **water tracker**
- **Progress** — range filters (1W–All), weight trend chart, muscle / body-fat deltas, 7-day activity bars, log measurements, personal records, and workout history (with delete)
- **Leaderboards** — Friends / Global / Weekly. Your points (100 per workout + 5 per active minute) are real; the other athletes are sample data
- **AI Coach** — chat with a coach that sees your workouts, meals and progress; it can suggest a workout and start it in one tap. Uses Claude via a server function, with a built-in offline coach as fallback
- **Lunar Workout Player** — animated side-view form guides, spoken coaching (browser speech, toggle in the player), written steps, swap or skip an exercise mid-session, smooth transitions, and a completion screen with XP and sharing
- **Lunar AI** — build a routine for your time, focus, level and equipment; ask in chat how to do an exercise or for easier, harder or similar options (these answers come from the app's own exercise library and work offline)
- **Lunar Rewards** — XP, levels (moon phases), 17 badges, daily and weekly challenges, five themes unlocked by level, and confetti for level-ups and badges
- **Lunar Community (local preview)** — friends, feed with likes and comments, workout sharing, groups and community challenges. The people, posts and groups are **sample profiles**; real friends and shared groups need accounts and a server, which this app doesn't have
- **Journal, calendar and recap** — daily check-ins (mood, energy, sleep, notes), a monthly calendar, weekly recap, accessibility settings and a customizable home screen
- **Settings** — edit your name and calorie / macro / active-minute goals, **export and import a JSON backup** (imports are validated), reset
- **Installable (PWA)** — add to your home screen and use it offline (production builds)
- **Premium (simulated payments, test mode)** — monthly ($9.99) or yearly ($79.99) plans, a full checkout with card validation (number checksum, expiry, CVC, ZIP), processing, declines, a billing history, cancel / resume, and automatic renewals when a billing date passes. **No real payment provider is connected and no money moves**; only the card brand and last 4 digits are stored. Test cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined, `4000 0000 0000 9995` has insufficient funds
  - **Adaptive training plans** — a 4-week programme (Foundation, Build, Peak, Deload) built from your goal, experience and how often you've really been training. Your weekly schedule drives the "Today's session" card on Home, including rest days. Rule-based and on-device
  - **Nutrition plans** — calorie and macro targets from your goal, activity and weight, a per-meal breakdown, and one tap to apply them as your daily goals. These are estimates, not medical advice
  - **Exclusive challenges** — five timed challenges (consistency, strength, active minutes, hydration, protein) that track progress from your real logs
  - **Ad-free** — free accounts see a Premium promo card on Home; Premium removes it
  - **Priority support** — a topic + message form flagged `[Priority]`. Set `VITE_SUPPORT_EMAIL` to send via the user's email app; without it the form copies the message instead (no inbox is connected)

Everything is stored locally in your browser (`localStorage`) — no account or server.

## AI Coach setup

The coach calls Claude from `api/coach.ts` (a Vercel serverless function) so your API key never reaches the browser.

1. Deploy `apex-fitness/` as a Vercel project (root directory `apex-fitness`; the folder keeps its old name so existing deploy settings and saved data keep working).
2. Add the environment variable `ANTHROPIC_API_KEY`. Optionally set `COACH_MODEL` (default `claude-opus-5-5`; use a cheaper model if you prefer).

Without the key — or under plain `npm run dev`, where `/api` doesn't run — the app uses its offline rule-based coach (labelled "Offline coach" in the chat). The endpoint is same-site only, rate-limited per IP, validates input, and only forwards a whitelisted summary of your data. Coaching is general guidance, not medical advice.

## Tech

React 18 · TypeScript (strict) · Vite · Tailwind CSS · Zustand · Anthropic SDK (server function)

## Tests

```bash
cd apex-fitness
npm test
```

Unit tests cover the routine generator, exercise lookup, challenges, levels, community data and backup round-trips.

## Run it

```bash
cd apex-fitness
npm install
npm run dev
```

Open http://localhost:5174 (best viewed at phone width).

## Build

```bash
npm run build
npm run preview
```
