-- CRUNCH Social (Shorts, long-form videos, posts, stories, communities, DMs). Builds on 0001_core_schema.sql.
-- Every privacy rule the app shows is enforced here with RLS + triggers; the client is never trusted with
-- counts, visibility of other people's content, or who may comment/message/follow.

create type social_kind as enum ('short','video','post');
create type social_visibility as enum ('public','followers','private');
create type comment_mode as enum ('everyone','followers','off');
create type reaction_type as enum ('like','love','interesting','helpful','creative');

-- ---------- profile social settings (client-editable, unlike role/birth_year) ----------
alter table profiles
  add column private_account boolean not null default false,
  add column who_can_comment comment_mode not null default 'everyone',
  add column who_can_message text not null default 'everyone' check (who_can_message in ('everyone','followers','nobody')),
  add column archive_stories boolean not null default true,
  add column cover_image text,
  add column links text[] not null default '{}' check (cardinality(links) <= 4);

-- ---------- uploads (files live in Storage; this is the metadata the server validates) ----------
create table media_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('image','video','captions')),
  storage_path text not null unique,            -- e.g. media/<owner>/<id>.mp4 in a private bucket, served with signed URLs
  mime text not null check (mime in ('image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime','text/vtt')),
  bytes bigint not null check (bytes > 0 and bytes <= 800 * 1024 * 1024),
  duration_s numeric check (duration_s is null or duration_s between 0 and 10800),
  width int, height int,
  renditions jsonb not null default '[]',        -- HLS/DASH ladders written by the transcoding function
  status text not null default 'uploaded' check (status in ('uploaded','processing','ready','rejected')),  -- set by server
  created_at timestamptz not null default now()
);

-- ---------- posts become the shared record for all three formats ----------
alter table posts
  add column kind social_kind not null default 'post',
  add column post_type text check (post_type in ('photo','carousel','text','recipe','combo','review','progress','question','poll','tip')),
  add column title text check (length(title) <= 100),
  add column media_id uuid references media_assets(id) on delete set null,
  add column thumb_id uuid references media_assets(id) on delete set null,
  add column captions_id uuid references media_assets(id) on delete set null,
  add column image_ids uuid[] not null default '{}' check (cardinality(image_ids) <= 10),
  add column duration_s numeric, add column trim_start numeric, add column trim_end numeric,
  add column chapters jsonb not null default '[]', add column overlay jsonb,
  add column hashtags text[] not null default '{}' check (cardinality(hashtags) <= 12),
  add column ingredients text[] not null default '{}',
  add column category text, add column rating int check (rating between 1 and 5),
  add column visibility social_visibility not null default 'public',
  add column comment_mode comment_mode not null default 'everyone',
  add column audience text not null default 'everyone' check (audience in ('everyone','adults')),
  add column community_id uuid, add column pinned boolean not null default false,
  -- counters are written by triggers only (see guard below)
  add column like_count int not null default 0, add column comment_count int not null default 0, add column save_count int not null default 0,
  add column share_count int not null default 0, add column view_count int not null default 0, add column watch_ms bigint not null default 0,
  add column completions int not null default 0;
alter table posts drop constraint posts_content_check, add constraint posts_content_check check (length(content) <= 5000);
create index posts_kind_feed_idx on posts (kind, created_at desc) where not hidden and visibility = 'public';
create index posts_user_idx on posts (user_id, created_at desc);
create index posts_tags_idx on posts using gin (hashtags);
create index posts_search_idx on posts using gin ((coalesce(title,'') || ' ' || content) gin_trgm_ops);

create table communities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  name text not null unique check (length(name) between 3 and 40),
  emoji text not null default '🍳', description text not null default '' check (length(description) <= 280),
  guidelines text[] not null default '{}', tags text[] not null default '{}',
  created_at timestamptz not null default now()
);
create table community_members (
  community_id uuid references communities(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('member','moderator')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
alter table posts add constraint posts_community_fk foreign key (community_id) references communities(id) on delete set null;

create table reactions (
  user_id uuid references profiles(id) on delete cascade,
  post_id uuid references posts(id) on delete cascade,
  type reaction_type not null default 'like',
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)          -- one reaction per person per item
);
create table poll_options (id uuid primary key default gen_random_uuid(), post_id uuid not null references posts(id) on delete cascade, label text not null check (length(label) <= 60), position int not null, ends_at timestamptz);
create table poll_votes (user_id uuid references profiles(id) on delete cascade, post_id uuid references posts(id) on delete cascade, option_id uuid not null references poll_options(id) on delete cascade, primary key (user_id, post_id));

alter table comments add column pinned boolean not null default false, add column hidden boolean not null default false, add column like_count int not null default 0;

create table follow_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references profiles(id) on delete cascade,
  target_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (requester_id, target_id), check (requester_id <> target_id)
);
create table mutes (muter_id uuid references profiles(id) on delete cascade, muted_id uuid references profiles(id) on delete cascade, primary key (muter_id, muted_id));
create table restrictions (owner_id uuid references profiles(id) on delete cascade, restricted_id uuid references profiles(id) on delete cascade, primary key (owner_id, restricted_id));
create table not_interested (user_id uuid references profiles(id) on delete cascade, target_type text check (target_type in ('post','user','tag')), target text, primary key (user_id, target_type, target));

create table stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  media_id uuid references media_assets(id) on delete set null,
  caption text not null default '' check (length(caption) <= 200),
  stickers jsonb not null default '[]', poll jsonb, mentions uuid[] not null default '{}', recipe_id uuid references recipes(id) on delete set null,
  audience text not null default 'everyone' check (audience in ('everyone','followers')),
  created_at timestamptz not null default now()
);
create index stories_live_idx on stories (user_id, created_at desc);
create table story_views (story_id uuid references stories(id) on delete cascade, viewer_id uuid references profiles(id) on delete cascade, reaction text, poll_choice text check (poll_choice in ('a','b')), viewed_at timestamptz not null default now(), primary key (story_id, viewer_id));

create table saved_items (user_id uuid references profiles(id) on delete cascade, item_type text check (item_type in ('post','recipe','combo')), item_id uuid, collection_id uuid references collections(id) on delete cascade, created_at timestamptz not null default now(), unique (user_id, item_type, item_id, collection_id));
alter table collections add column is_public boolean not null default false;
create table watch_history (user_id uuid references profiles(id) on delete cascade, post_id uuid references posts(id) on delete cascade, position_s numeric not null default 0, duration_s numeric, updated_at timestamptz not null default now(), primary key (user_id, post_id));
create table drafts (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles(id) on delete cascade, kind social_kind not null, data jsonb not null, updated_at timestamptz not null default now());
-- analytics source of truth: one row per real view, written by the viewer, aggregated by trigger
create table view_events (id bigint generated always as identity primary key, post_id uuid not null references posts(id) on delete cascade, viewer_id uuid not null references profiles(id) on delete cascade, watched_ms int not null check (watched_ms between 0 and 10800000), fraction numeric not null check (fraction between 0 and 1), created_at timestamptz not null default now());
create table profile_visits (profile_id uuid references profiles(id) on delete cascade, visitor_id uuid references profiles(id) on delete cascade, day date not null default current_date, primary key (profile_id, visitor_id, day));

create table threads (id uuid primary key default gen_random_uuid(), group_name text check (length(group_name) <= 40), created_by uuid not null references profiles(id) on delete cascade, created_at timestamptz not null default now());
create table thread_members (thread_id uuid references threads(id) on delete cascade, user_id uuid references profiles(id) on delete cascade, accepted boolean not null default true, last_read_at timestamptz, primary key (thread_id, user_id));
create table messages (
  id uuid primary key default gen_random_uuid(), thread_id uuid not null references threads(id) on delete cascade, sender_id uuid not null references profiles(id) on delete cascade,
  body text not null default '' check (length(body) <= 2000), image_id uuid references media_assets(id) on delete set null,
  share_type text check (share_type in ('post','short','video','recipe','story','combo')), share_id uuid,
  created_at timestamptz not null default now(), check (length(body) > 0 or image_id is not null or share_id is not null)
);
create index messages_thread_idx on messages (thread_id, created_at);

alter table notifications add column category text not null default 'social' check (category in ('social','creator','comments','system')), add column link text, add column actor_id uuid references profiles(id) on delete set null;
alter table reports drop constraint if exists reports_target_type_check;

-- ---------- helpers ----------
create function blocked_between(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;
create function follows_user(follower uuid, target uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from follows where follower_id = follower and following_id = target);
$$;
create function viewer_age() returns int language sql stable security definer set search_path = public as $$
  select extract(year from now())::int - birth_year from profiles where id = auth.uid();
$$;
/** The single visibility rule for posts, Shorts and videos (mirrors canSee() in src/social/core.ts). */
create function can_see_post(p posts) returns boolean language sql stable security definer set search_path = public as $$
  select p.user_id = auth.uid() or is_staff() or (
    not p.hidden and not blocked_between(p.user_id, auth.uid())
    and p.visibility <> 'private'
    and (p.visibility = 'public' or follows_user(auth.uid(), p.user_id))
    and (not (select private_account from profiles where id = p.user_id) or follows_user(auth.uid(), p.user_id))
    and (p.audience = 'everyone' or coalesce(viewer_age(), 0) >= 18)
  );
$$;
create function is_thread_member(t uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from thread_members where thread_id = t and user_id = auth.uid());
$$;
create function is_community_mod(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from communities where id = c and owner_id = auth.uid()) or exists (select 1 from community_members where community_id = c and user_id = auth.uid() and role = 'moderator');
$$;

-- ---------- triggers: spam limits, minors, counters ----------
create function posts_before() returns trigger language plpgsql security definer set search_path = public as $$
declare age int;
begin
  if tg_op = 'INSERT' then
    if (select count(*) from posts where user_id = new.user_id and created_at > now() - interval '10 minutes') >= 6 then raise exception 'posting too quickly'; end if;
    if length(new.content) >= 12 and exists (select 1 from posts where user_id = new.user_id and created_at > now() - interval '24 hours' and lower(regexp_replace(content, '\s+', ' ', 'g')) = lower(regexp_replace(new.content, '\s+', ' ', 'g'))) then raise exception 'duplicate post'; end if;
    select extract(year from now())::int - birth_year into age from profiles where id = new.user_id;
    if coalesce(age, 0) < 18 then new.audience := 'everyone'; end if;
    if new.community_id is not null and not exists (select 1 from community_members where community_id = new.community_id and user_id = new.user_id) and not exists (select 1 from communities where id = new.community_id and owner_id = new.user_id) then raise exception 'join the community to post there'; end if;
    new.like_count := 0; new.comment_count := 0; new.save_count := 0; new.share_count := 0; new.view_count := 0; new.watch_ms := 0; new.completions := 0;
  elsif auth.uid() is not null and not is_staff() and pg_trigger_depth() = 1 then
    -- clients may edit their own text/settings, never counters or moderation state (counter triggers run nested)
    if (new.like_count, new.comment_count, new.save_count, new.share_count, new.view_count, new.watch_ms, new.completions, new.hidden)
       is distinct from (old.like_count, old.comment_count, old.save_count, old.share_count, old.view_count, old.watch_ms, old.completions, old.hidden) then
      raise exception 'counters and moderation fields are server-managed';
    end if;
  end if;
  return new;
end $$;
create trigger posts_before before insert or update on posts for each row execute function posts_before();

create function comments_before() returns trigger language plpgsql security definer set search_path = public as $$
declare p posts; mode comment_mode;
begin
  select * into p from posts where id = new.post_id;
  if tg_op = 'INSERT' then
    if not can_see_post(p) then raise exception 'not allowed'; end if;
    if p.user_id <> new.user_id then
      mode := greatest(p.comment_mode, (select who_can_comment from profiles where id = p.user_id));
      if p.comment_mode = 'off' or mode = 'off' then raise exception 'comments are off'; end if;
      if (p.comment_mode = 'followers' or mode = 'followers') and not follows_user(p.user_id, new.user_id) then raise exception 'only people the creator follows can comment'; end if;
      if exists (select 1 from restrictions where owner_id = p.user_id and restricted_id = new.user_id) then raise exception 'restricted'; end if;
    end if;
    if (select count(*) from comments where user_id = new.user_id and created_at > now() - interval '30 seconds') >= 5 then raise exception 'commenting too quickly'; end if;
    new.pinned := false; new.hidden := false; new.like_count := 0;
  elsif auth.uid() is not null and not is_staff() and pg_trigger_depth() = 1 then
    -- only the post's creator may pin; only staff hide; nobody edits counters
    if new.pinned is distinct from old.pinned and p.user_id <> auth.uid() then raise exception 'only the creator can pin'; end if;
    if (new.hidden, new.like_count, new.content, new.user_id) is distinct from (old.hidden, old.like_count, old.content, old.user_id) then raise exception 'not allowed'; end if;
  end if;
  return new;
end $$;
create trigger comments_before before insert or update on comments for each row execute function comments_before();

create function bump(tbl text, col text, row_id uuid, delta int) returns void language plpgsql security definer set search_path = public as $$
begin execute format('update %I set %I = greatest(0, %I + $1) where id = $2', tbl, col, col) using delta, row_id; end $$;
revoke execute on function bump(text, text, uuid, int) from public;
create function counters_after() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'reactions' then perform bump('posts', 'like_count', coalesce(new.post_id, old.post_id), case when tg_op = 'INSERT' then 1 when tg_op = 'DELETE' then -1 else 0 end);
  elsif tg_table_name = 'comments' then perform bump('posts', 'comment_count', coalesce(new.post_id, old.post_id), case when tg_op = 'INSERT' then 1 else -1 end);
  elsif tg_table_name = 'view_events' then
    update posts set view_count = view_count + 1, watch_ms = watch_ms + new.watched_ms, completions = completions + (new.fraction >= 0.9)::int where id = new.post_id and user_id <> new.viewer_id;
  end if;
  return null;
end $$;
create trigger reactions_count after insert or update or delete on reactions for each row execute function counters_after();
create trigger comments_count after insert or delete on comments for each row execute function counters_after();
create trigger views_count after insert on view_events for each row execute function counters_after();

-- private accounts: a direct follow must be approved through follow_requests
create function follows_before() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if blocked_between(new.follower_id, new.following_id) then raise exception 'blocked'; end if;
  if (select private_account from profiles where id = new.following_id) and auth.uid() = new.follower_id then raise exception 'this account is private: send a follow request'; end if;
  return new;
end $$;
create trigger follows_before before insert on follows for each row execute function follows_before();
create function approve_follow_request(rid uuid) returns void language plpgsql security definer set search_path = public as $$
declare r follow_requests;
begin
  select * into r from follow_requests where id = rid and target_id = auth.uid();
  if r.id is null then raise exception 'request not found'; end if;
  insert into follows (follower_id, following_id) values (r.requester_id, r.target_id) on conflict do nothing;
  delete from follow_requests where id = rid;
  insert into notifications (user_id, type, content, category, actor_id, link) values (r.requester_id, 'follow', 'accepted your follow request', 'social', auth.uid(), '/creator/' || auth.uid());
end $$;
-- blocking removes follows both ways
create function blocks_after() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from follows where (follower_id = new.blocker_id and following_id = new.blocked_id) or (follower_id = new.blocked_id and following_id = new.blocker_id);
  delete from follow_requests where (requester_id = new.blocker_id and target_id = new.blocked_id) or (requester_id = new.blocked_id and target_id = new.blocker_id);
  return null;
end $$;
create trigger blocks_after after insert on blocks for each row execute function blocks_after();

-- DMs: respect who_can_message, blocks and minors; strangers land in requests (accepted = false)
create function start_thread(other uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare t uuid; pref text; minor boolean;
begin
  if blocked_between(auth.uid(), other) then raise exception 'cannot message this person'; end if;
  select who_can_message, extract(year from now())::int - birth_year < 18 into pref, minor from profiles where id = other;
  if pref = 'nobody' or ((pref = 'followers' or minor) and not follows_user(other, auth.uid())) then raise exception 'not accepting messages'; end if;
  select tm.thread_id into t from thread_members tm join thread_members tm2 on tm2.thread_id = tm.thread_id and tm2.user_id = other join threads th on th.id = tm.thread_id and th.group_name is null where tm.user_id = auth.uid() limit 1;
  if t is not null then return t; end if;
  insert into threads (created_by) values (auth.uid()) returning id into t;
  insert into thread_members (thread_id, user_id, accepted) values (t, auth.uid(), true), (t, other, follows_user(other, auth.uid()));
  return t;
end $$;
create function messages_before() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from thread_members where thread_id = new.thread_id and user_id = new.sender_id) then raise exception 'not a member'; end if;
  if exists (select 1 from thread_members m where m.thread_id = new.thread_id and m.user_id <> new.sender_id and blocked_between(m.user_id, new.sender_id)) and (select group_name from threads where id = new.thread_id) is null then raise exception 'blocked'; end if;
  if (select count(*) from messages where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 30 then raise exception 'sending too quickly'; end if;
  update thread_members set accepted = true where thread_id = new.thread_id and user_id = new.sender_id;  -- replying accepts a request
  return new;
end $$;
create trigger messages_before before insert on messages for each row execute function messages_before();

create function stories_before() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select extract(year from now())::int - birth_year from profiles where id = new.user_id) < 18 then new.audience := 'followers'; end if;
  return new;
end $$;
create trigger stories_before before insert on stories for each row execute function stories_before();

-- ---------- row level security ----------
do $$ declare t text; begin
  for t in select unnest(array['media_assets','communities','community_members','reactions','poll_options','poll_votes','follow_requests','mutes','restrictions',
    'not_interested','stories','story_views','saved_items','watch_history','drafts','view_events','profile_visits','threads','thread_members','messages']) loop
    execute format('alter table %I enable row level security', t);
  end loop; end $$;

drop policy posts_read on posts;
create policy posts_read on posts for select using (can_see_post(posts));
drop policy posts_write on posts;
create policy posts_write on posts for insert with check (user_id = auth.uid() and hidden = false);
drop policy comments_read on comments;
create policy comments_read on comments for select using ((not hidden or user_id = auth.uid() or is_staff()) and can_see_post((select p from posts p where p.id = comments.post_id)) and not blocked_between(user_id, auth.uid()));
create policy comments_update on comments for update using (user_id = auth.uid() or exists (select 1 from posts p where p.id = post_id and p.user_id = auth.uid()) or is_staff());
drop policy comments_delete on comments;
create policy comments_delete on comments for delete using (user_id = auth.uid() or exists (select 1 from posts p where p.id = post_id and p.user_id = auth.uid()) or is_staff());
drop policy follows_read on follows;
create policy follows_read on follows for select using (not blocked_between(follower_id, auth.uid()) and not blocked_between(following_id, auth.uid()));
drop policy follows_own on follows;
create policy follows_insert on follows for insert with check (follower_id = auth.uid());
create policy follows_delete on follows for delete using (follower_id = auth.uid() or following_id = auth.uid());  -- unfollow, or remove a follower

create policy media_owner on media_assets for all using (owner_id = auth.uid()) with check (owner_id = auth.uid() and status = 'uploaded');
create policy media_read on media_assets for select using (status = 'ready' and exists (select 1 from posts p where (p.media_id = media_assets.id or p.thumb_id = media_assets.id or p.captions_id = media_assets.id or media_assets.id = any(p.image_ids)) and can_see_post(p)));
create policy comm_read on communities for select using (true);
create policy comm_create on communities for insert with check (owner_id = auth.uid() and (select count(*) from communities where owner_id = auth.uid()) < 5);
create policy comm_update on communities for update using (owner_id = auth.uid() or is_staff());
create policy cm_read on community_members for select using (true);
create policy cm_join on community_members for insert with check (user_id = auth.uid() and role = 'member');
create policy cm_leave on community_members for delete using (user_id = auth.uid() or is_community_mod(community_id));
create policy cm_promote on community_members for update using (is_community_mod(community_id));
create policy posts_mod on posts for update using (community_id is not null and is_community_mod(community_id)) with check (community_id is null);  -- mods remove from community
create policy react_read on reactions for select using (true);
create policy react_own on reactions for all using (user_id = auth.uid()) with check (user_id = auth.uid() and can_see_post((select p from posts p where p.id = post_id)));
create policy poll_read on poll_options for select using (true);
create policy poll_write on poll_options for insert with check (exists (select 1 from posts p where p.id = post_id and p.user_id = auth.uid()));
create policy vote_own on poll_votes for all using (user_id = auth.uid()) with check (user_id = auth.uid() and coalesce((select ends_at from poll_options where id = option_id), 'infinity') > now());
create policy vote_read on poll_votes for select using (true);
create policy fr_read on follow_requests for select using (requester_id = auth.uid() or target_id = auth.uid());
create policy fr_create on follow_requests for insert with check (requester_id = auth.uid() and not blocked_between(requester_id, target_id));
create policy fr_delete on follow_requests for delete using (requester_id = auth.uid() or target_id = auth.uid());
create policy mutes_own on mutes for all using (muter_id = auth.uid()) with check (muter_id = auth.uid());
create policy restr_own on restrictions for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy ni_own on not_interested for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- stories: live for 24h to permitted viewers; the owner keeps an archive
create policy stories_read on stories for select using (user_id = auth.uid() or (
  created_at > now() - interval '24 hours' and not blocked_between(user_id, auth.uid())
  and (audience = 'everyone' or follows_user(auth.uid(), user_id))
  and (not (select private_account from profiles where id = stories.user_id) or follows_user(auth.uid(), user_id))));
create policy stories_own on stories for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy sv_own on story_views for all using (viewer_id = auth.uid()) with check (viewer_id = auth.uid() and exists (select 1 from stories s where s.id = story_id));
create policy sv_owner_read on story_views for select using (exists (select 1 from stories s where s.id = story_id and s.user_id = auth.uid()));
create policy saved_own on saved_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy saved_public on saved_items for select using (exists (select 1 from collections c where c.id = collection_id and c.is_public));
create policy history_own on watch_history for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy drafts_own on drafts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy views_insert on view_events for insert with check (viewer_id = auth.uid() and can_see_post((select p from posts p where p.id = post_id)));
create policy views_creator on view_events for select using (exists (select 1 from posts p where p.id = post_id and p.user_id = auth.uid()));  -- analytics
create policy visits_insert on profile_visits for insert with check (visitor_id = auth.uid() and visitor_id <> profile_id);
create policy visits_owner on profile_visits for select using (profile_id = auth.uid());
create policy threads_read on threads for select using (is_thread_member(id));
create policy threads_group on threads for insert with check (created_by = auth.uid() and group_name is not null);
create policy tm_read on thread_members for select using (is_thread_member(thread_id));
create policy tm_add on thread_members for insert with check (exists (select 1 from threads t where t.id = thread_id and t.created_by = auth.uid()) and not blocked_between(user_id, auth.uid()));
create policy tm_self on thread_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tm_leave on thread_members for delete using (user_id = auth.uid());
create policy msg_read on messages for select using (is_thread_member(thread_id));
create policy msg_send on messages for insert with check (sender_id = auth.uid() and is_thread_member(thread_id));

-- Storage (Supabase): one private bucket "media"; uploads only into your own folder, reads through signed URLs
-- issued by a server function after it checks can_see_post(). Applied only where the storage schema exists.
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    execute $p$create policy media_upload on storage.objects for insert to authenticated with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
    execute $p$create policy media_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  end if;
end $$;
