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

## Run it

```bash
cd focusday
npm install
cp .env.example .env     # optional: add ANTHROPIC_API_KEY for AI planning
npm run dev              # http://localhost:5174
```

Without an API key the app runs in **demo mode** with a simple built-in planner.

## Layout

```
server/planner.ts   Claude prompts + JSON parsing + demo fallback
server/index.ts     /api/plan, /api/unstick
shared/types.ts     Types shared by client and server
src/                React UI (BrainDump -> PlanView -> FocusMode), localStorage persistence
```

## Next steps toward a paid product

Accounts + sync across devices, daily reminder notifications, recurring tasks,
calendar import, and a subscription (free: 1 plan/day; paid: unlimited plans,
"I'm stuck", history and insights).
