# Crunch Social

The social app for Crunch, separate from the main Crunch app: **Shorts** (vertical food videos), long-form **Videos**,
**Posts** (photos, carousels, recipes, reviews, questions, polls), **Stories**, **Food Communities**, **Messages**,
creator profiles with analytics, search, trending and notifications. Every Short, video and post can carry a full recipe.

```bash
npm install
npm run dev        # http://localhost:5175
npm run build      # typecheck + production build
npm run test:unit  # ranking, visibility, spam and parsing rules
npm run test:e2e   # browser tests + every-screen sweep (needs `npm run dev` running)
npm run test:perf  # phone performance probe, 4x slower CPU (needs `npm run build && npx vite preview --port 5176`)
```

Design: a phone app laid out like a video app, always in dark mode: top bar that slides away on scroll, category chips,
full-width video rows, Shorts shelves, bottom tabs **Home · Shorts · Create · Posts · You**, channel pages with Subscribe,
and a watch page with the player pinned at the top. On larger screens it stays a phone-width column.

Stack: React 18 · TypeScript (strict) · Vite · Tailwind · React Router 7 · Zustand.

## How it relates to Crunch

- It's its own app: own build, own deployment (`vercel.json`), own installable app (PWA), own storage keys.
- Recipe pages, the Food Combiner, the Marketplace and cook mode open in the main Crunch app. Set `VITE_CRUNCH_URL`
  (see `.env.example`) to where Crunch is deployed; locally it points at `http://localhost:5173`.
- Crunch links here through `VITE_SOCIAL_URL` (sidebar "Crunch Social", "Post a Short or video", Community → "Watch on Crunch Social").
- **Today both apps keep data in the browser**, so accounts, posts and messages are per app and per device. With the shared
  backend (`../supabase/migrations/0001_core_schema.sql` + `0002_social.sql`) both apps use the same accounts and recipes.
  See `../docs/BACKEND.md` → "Crunch Social".

## Layout

- `src/social/` — the social platform: `core.ts` (pure rules: ranking, trending, visibility, spam), `slice.ts` (store actions),
  `kit.tsx` (shared UI), `Player.tsx`, `Stories.tsx`, `pages/`.
- `src/pages/Bites.tsx` — the Shorts feed. `src/pages/Messages.tsx` — DMs.
- Shared foundations copied from Crunch: `store.ts`, `ui.tsx`, `glass.tsx`, `theme.tsx`, `safety*.ts`, `data.ts`.
