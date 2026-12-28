# LifeFlow: Supabase setup

LifeFlow runs in two modes:

- **Local development mode** (default, no setup): data is kept in this browser's localStorage and `/api/lifeflow/*` is not protected. The server prints a warning at start. Production refuses to start in this mode.
- **Cloud mode**: Supabase handles sign-in (email and Google), Postgres storage and private file uploads.

## One-time setup (you do this; nothing here needs the service-role key)

1. Create a project at supabase.com.
2. Run `supabase/migrations/0001_lifeflow_schema.sql` (SQL editor, or `supabase db push`). It creates the tables, row-level security and the private `attachments` bucket.
3. Authentication → Providers: email is on by default. For Google, create an OAuth client in Google Cloud Console (redirect URI shown on the Supabase Google provider page) and paste its ID and secret into Supabase.
4. Authentication → URL Configuration: set Site URL and add `http://localhost:5173` as a redirect URL for development.
5. Copy Project URL and anon key (Settings → API) into `.env` as `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Do not paste them into chat.

## How access is enforced

- Every user-owned table has `user_id default auth.uid()` and one policy: a signed-in user can read and write only rows where `user_id` is theirs. Tested with two users: the second sees none of the first's rows and updates none.
- Files live at `<user_id>/<file>` in a private bucket; storage policies only allow your own folder, and files open through short-lived signed links.
- The Express server verifies the bearer token with Supabase (`server/auth.ts`) on everything under `/api/lifeflow`. The browser's claim about who it is is never trusted.

## How data is stored and synced

- All records (tasks, events, notes, goals, habits, decks, quizzes, study sessions, homework, conversations) live in one `records` table as JSON, plus one `profiles` row for settings. The app's types are still changing, so adding a field needs no migration. The browser re-validates everything it loads with `validate.ts`. Trade-off: no server-side column queries yet.
- `data/supabase/cloudSession.ts` connects `store.ts` to Supabase after sign-in. First sign-in to an empty account uploads this browser's data; otherwise the cloud copy wins. Each later change is pushed in order. Signing out clears local data on that browser.
- `store.ts` has only a small hook for this (`setSyncHook`, `replaceState`, `reportStorageError`). Screens are unchanged.
- The assistant calls send the user's token (`authHeaders`).

## Known limits

- The sign-in screen (email, Google, forgot password) is in `src/lifeflow/auth/`. It shows only when Supabase is configured; otherwise Settings → Account says plainly that this is local development mode. Checked in a browser against an unreachable Supabase URL (screen renders, failure shows an error), never against a real project.
- Sync is last-write-wins per record. Two devices editing the same record at once can overwrite each other. No live updates between devices yet.
- Conversations are one record each, so a very long chat is capped at 1 MB.
- Not tested against a real Supabase project: only the migration and row-level security were run, on a scratch Postgres.
