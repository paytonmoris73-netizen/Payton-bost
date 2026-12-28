-- LifeFlow schema.
--
-- Design: the app's record types are nested documents (a deck holds its cards, a goal its
-- milestones) and are still evolving, so every collection is stored in ONE table, `records`,
-- as validated JSON. Adding a field to a type therefore needs no migration; the browser
-- re-validates everything it loads (src/lifeflow/data/validate.ts). Trade-off: no SQL column
-- queries yet. When a screen needs one (e.g. "tasks due this week" server-side), add a
-- generated column or index on records.data without changing the app.
--
-- Every table is owned by a user and protected by row-level security: a signed-in user can
-- read and write only their own rows, even if the app code has a bug.
-- Apply with: supabase db push   (or paste into the Supabase SQL editor)

create function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- One row per user: their settings (theme, time zone, voice, ...).
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  settings jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Every record: tasks, events, notes, goals, habits, decks, quizzes, sessions, homework, conversations.
create table public.records (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  collection text not null check (collection in
    ('tasks','events','notes','goals','habits','decks','quizzes','sessions','homework','conversations')),
  id text not null check (char_length(id) between 1 and 100),
  data jsonb not null check (pg_column_size(data) < 1048576),  -- under 1 MB per record
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, id)
);

-- In-app notifications (not part of the browser's local data yet).
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  link_collection text,
  link_id text,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.notifications (user_id, read, created_at desc);

-- File attachments: the bytes live in the private "attachments" bucket.
create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  link_collection text,   -- which record it belongs to, e.g. 'homework'
  link_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (storage_path like user_id::text || '/%')   -- must sit in the owner's folder (matches storage policy)
);

-- Row-level security + updated_at triggers.
do $$
declare t text;
begin
  foreach t in array array['profiles','records','notifications','attachments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy "own rows" on public.%I for all to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))$p$, t);
    execute format('create trigger set_updated_at before update on public.%I
      for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Private file storage. Files live at <user_id>/<file>; users may only touch their own folder.
insert into storage.buckets (id, name, public, file_size_limit)
values ('attachments', 'attachments', false, 26214400)  -- 25 MB per file
on conflict (id) do nothing;

create policy "own files read"   on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files update" on storage.objects for update to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
