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

## Known limits

- A foreign key such as `tasks.subject_id` does not check that the referenced row belongs to the same user. Another user's row can't be read, but a crafted request could attach to a guessed id. Low risk with random UUIDs; tighten with composite keys later.
- `src/lifeflow/data/supabase/cloudStore.ts` covers tasks, events, settings and uploads. It is not yet wired into `store.ts` (owned by the build thread). Planned seam: when `cloudEnabled`, `load` becomes `loadCloud()` after sign-in and each action also calls `saveTask` etc. Tables exist for notes, goals, habits, decks, quizzes, homework and AI conversations, but study sessions and any newer fields on those types still need columns and mappers.
- No sign-in screen yet; helpers are in `data/supabase/client.ts`.
