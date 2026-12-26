-- Matrix Dock online database. Paste this whole file into Supabase > SQL Editor > Run.
-- Safe to run again: it keeps your members, requests and plan edits.
-- The browser can only call public.dock_api(); the tables are private.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists dock;
revoke all on schema dock from public, anon, authenticated;

create table if not exists dock.config (
  one boolean primary key default true check (one),
  settings jsonb not null,
  owner_code text not null,
  code_fails int not null default 0,
  code_locked_until timestamptz
);
create table if not exists dock.users (
  id text primary key, username text not null, name text not null unique, hash text not null,
  is_owner boolean not null default false, fails int not null default 0,
  locked_until timestamptz, created_at timestamptz not null default now()
);
create table if not exists dock.sessions (
  token_hash text primary key, user_id text not null references dock.users on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists dock.items (
  id text primary key, name text not null, tier text not null, price int not null,
  points_price int not null, descr text not null, active boolean not null default true, pos serial
);
create table if not exists dock.requests (
  id text primary key, code text not null, user_id text not null references dock.users,
  item_id text not null, name text not null, tier text not null, kind text not null,
  price int not null, points int not null, pay_method text not null, proof text not null,
  message text not null, status text not null default 'pending', owner_msg text not null default '',
  balance_at int not null, created_at timestamptz not null default now()
);
create table if not exists dock.plans (
  id text primary key, user_id text not null references dock.users, request_id text,
  name text not null, tier text not null, status text not null default 'active',
  user_msg text not null default '', owner_note text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists dock.ledger (
  id bigserial primary key, user_id text not null references dock.users, delta int not null,
  remaining int not null, reason text not null, request_id text,
  created_at timestamptz not null default now(), expires_at timestamptz
);

-- Your owner code. Change it here BEFORE running if other people can see this file.
insert into dock.config (settings, owner_code) values (
  '{"siteName":"MATRIX DOCK","currency":"snacks","pointsPerUnit":100,"expiryDays":0,"shopOpen":true,
    "payNote":"Give your snack at school, then tell us below what you gave and when.",
    "payMethods":"Chips, Smarties, Ice cream, Other",
    "mult":{"standard":1,"pro":1.5,"archer":2}}',
  '320195'
) on conflict (one) do nothing;

do $$ begin
  if not exists (select 1 from dock.items) then
    insert into dock.items (id,name,tier,price,points_price,descr) values
      ('standard','Standard','standard',100,500,'The everyday plan.'),
      ('pro','Pro','pro',200,1000,'More than Standard, and 1.5× points.'),
      ('archer','Archer Matrix','archer',400,2000,'The top plan, with double points.');
  end if;
end $$;

create or replace function dock.new_id() returns text language sql volatile
set search_path = extensions, pg_temp
as $$ select encode(gen_random_bytes(12), 'hex') $$;

create or replace function dock.whole(v text, lo int, hi int, label text) returns int language plpgsql
as $$
begin
  if v is null or v !~ '^-?[0-9]{1,9}$' or v::int < lo or v::int > hi then
    raise exception '% must be a whole number from % to %', label, lo, hi;
  end if;
  return v::int;
end $$;

create or replace function dock.clip(v text, n int) returns text language sql immutable
as $$ select left(btrim(coalesce(v,''), E' \t\r\n'), n) $$;

create or replace function dock.balance(uid text) returns int language sql stable
as $$ select coalesce(sum(remaining),0)::int from dock.ledger
      where user_id = uid and (expires_at is null or expires_at > now()) $$;

create or replace function dock.add_points(uid text, amount int, why text, rid text) returns void language plpgsql
as $$
declare days int := (select (settings->>'expiryDays')::int from dock.config);
begin
  insert into dock.ledger (user_id,delta,remaining,reason,request_id,expires_at)
  values (uid, amount, amount, why, rid, case when days > 0 then now() + make_interval(days => days) end);
end $$;

create or replace function dock.take_points(uid text, amount int, why text) returns void language plpgsql
as $$
declare l record; need int := amount; t int;
begin
  for l in select id, remaining from dock.ledger
    where user_id = uid and remaining > 0 and (expires_at is null or expires_at > now())
    order by expires_at nulls last, created_at, id for update
  loop
    exit when need <= 0;
    t := least(l.remaining, need);
    update dock.ledger set remaining = remaining - t where id = l.id;
    need := need - t;
  end loop;
  if amount - need > 0 then
    insert into dock.ledger (user_id,delta,remaining,reason) values (uid, -(amount - need), 0, why);
  end if;
end $$;

create or replace function dock.earned(price int, tier text) returns int language sql stable
as $$ select floor(price::numeric / 100 * (settings->>'pointsPerUnit')::numeric * (settings->'mult'->>tier)::numeric)::int from dock.config $$;

create or replace function public.dock_api(action text, token text default '', args jsonb default '{}')
returns jsonb language plpgsql security definer
set search_path = dock, extensions, pg_temp
as $$
declare
  me dock.users; u dock.users; rq dock.requests; pl dock.plans; it dock.items; cfg dock.config;
  x jsonb; nm text; pw text; tok text; k text; msg text; why text; method text;
  n int; d int; t int; cost int; bal int; left_pts int; m numeric; r record;
begin
  if action in ('signup','login') then
    nm := trim(coalesce(args->>'username',''));
    pw := coalesce(args->>'password','');
    if action = 'signup' then
      if nm !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'Username must be 3-20 letters, numbers or _'; end if;
      if length(pw) < 6 or length(pw) > 72 then raise exception 'Password must be 6-72 characters'; end if;
      insert into users (id,username,name,hash) values (new_id(), nm, lower(nm), crypt(pw, gen_salt('bf')))
        on conflict (name) do nothing returning * into me;
      if me.id is null then raise exception 'That username is taken'; end if;
    else
      select * into me from users where name = lower(nm) for update;
      if me.locked_until > now() then return jsonb_build_object('error','Too many tries. Wait 5 minutes.'); end if;
      if me.id is null or me.hash <> crypt(pw, me.hash) then
        -- returned (not raised) so the failed-try counter is saved
        update users set fails = case when fails >= 7 then 0 else fails + 1 end,
          locked_until = case when fails >= 7 then now() + interval '5 minutes' else locked_until end
          where id = me.id;
        return jsonb_build_object('error','Wrong username or password');
      end if;
      update users set fails = 0 where id = me.id;
    end if;
    tok := encode(gen_random_bytes(32), 'hex');
    insert into sessions (token_hash,user_id) values (encode(digest(tok,'sha256'),'hex'), me.id);
    return jsonb_build_object('token', tok);
  end if;

  delete from sessions where created_at < now() - interval '60 days';
  if action = 'logout' then
    delete from sessions where token_hash = encode(digest(coalesce(token,''),'sha256'),'hex');
    return '{}';
  end if;
  select usr.* into me from sessions s join users usr on usr.id = s.user_id
    where s.token_hash = encode(digest(coalesce(token,''),'sha256'),'hex');
  if me.id is null then raise exception 'Please sign in again'; end if;

  if action = 'state' then
    select * into cfg from config;
    return jsonb_build_object(
      'me', jsonb_build_object('id',me.id,'username',me.username,'isOwner',me.is_owner,'points',balance(me.id),
        'nextExpiry', (select jsonb_build_object('amount',remaining,'at',expires_at) from ledger
          where user_id = me.id and remaining > 0 and expires_at > now() order by expires_at limit 1)),
      'ownerExists', exists(select 1 from users where is_owner),
      'settings', cfg.settings,
      'items', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'tier',tier,'price',price,'pointsPrice',points_price,'desc',descr,'active',active) order by pos),'[]')
        from items where me.is_owner or active),
      'requests', (select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'code',q.code,'userId',q.user_id,'username',q.username,'itemId',q.item_id,'name',q.name,'tier',q.tier,
          'kind',q.kind,'price',q.price,'points',q.points,'payMethod',q.pay_method,'proof',q.proof,'message',q.message,'status',q.status,'ownerMsg',q.owner_msg,'balanceAt',q.balance_at,'createdAt',q.created_at) order by q.created_at desc),'[]')
        from (select rr.*, usr.username from requests rr join users usr on usr.id = rr.user_id
          where me.is_owner or rr.user_id = me.id order by (rr.status = 'pending') desc, rr.created_at desc limit 300) q),
      'plans', (select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'userId',q.user_id,'username',q.username,'requestId',q.request_id,'name',q.name,'tier',q.tier,
          'status',q.status,'userMsg',q.user_msg,'ownerNote',q.owner_note,'createdAt',q.created_at) order by q.created_at desc),'[]')
        from (select p.*, usr.username from plans p join users usr on usr.id = p.user_id
          where me.is_owner or p.user_id = me.id order by (p.user_msg <> '') desc, (p.status <> 'ended') desc, p.created_at desc limit 500) q),
      'history', (select coalesce(jsonb_agg(jsonb_build_object('delta',q.delta,'remaining',q.remaining,'reason',q.reason,'createdAt',q.created_at,'expiresAt',q.expires_at) order by q.created_at desc, q.id desc),'[]')
        from (select * from ledger where user_id = me.id order by created_at desc, id desc limit 50) q),
      'players', case when me.is_owner then (select coalesce(jsonb_agg(jsonb_build_object('id',id,'username',username,'isOwner',is_owner,'points',balance(id),'createdAt',created_at) order by created_at),'[]') from users)
        else '[]'::jsonb end);
  end if;

  if action = 'claim_owner' then
    select * into cfg from config for update;
    if exists(select 1 from users where is_owner) then return jsonb_build_object('error','This dock already has an owner'); end if;
    if cfg.code_locked_until > now() then return jsonb_build_object('error','Too many tries. Wait an hour.'); end if;
    if trim(coalesce(args->>'code','')) <> cfg.owner_code then
      update config set code_fails = case when code_fails >= 4 then 0 else code_fails + 1 end,
        code_locked_until = case when code_fails >= 4 then now() + interval '1 hour' else code_locked_until end;
      return jsonb_build_object('error','Wrong code');
    end if;
    update users set is_owner = true where id = me.id;
    return '{}';
  end if;

  if action = 'change_password' then
    pw := coalesce(args->>'password','');
    if length(pw) < 6 or length(pw) > 72 then raise exception 'Password must be 6-72 characters'; end if;
    if me.hash <> crypt(coalesce(args->>'current',''), me.hash) then return jsonb_build_object('error','Current password is wrong'); end if;
    update users set hash = crypt(pw, gen_salt('bf')) where id = me.id;
    delete from sessions where user_id = me.id and token_hash <> encode(digest(token,'sha256'),'hex');
    return '{}';
  end if;

  -- Anything that moves points locks the member's row first,
  -- so two clicks at once can never spend or award the same points twice.
  if action = 'send_request' then
    perform 1 from users where id = me.id for update;
    select * into cfg from config;
    if not (cfg.settings->>'shopOpen')::boolean then raise exception 'The shop is closed right now'; end if;
    if (select count(*) from requests where user_id = me.id and status = 'pending') >= 5 then raise exception 'You already have 5 requests waiting'; end if;
    select * into it from items where id = args->>'itemId' and active;
    if it.id is null then raise exception 'That plan is no longer available'; end if;
    msg := clip(args->>'message', 300);
    k := args->>'kind';
    why := ''; method := 'Points';
    if k = 'money' then
      cost := it.price;
      method := clip(args->>'payMethod', 40);
      why := clip(args->>'proof', 300);
      if not exists (select 1 from unnest(string_to_array(cfg.settings->>'payMethods', ',')) p where trim(p) = method and method <> '') then raise exception 'Pick how you paid'; end if;
      if length(why) < 3 then raise exception 'Tell us how and when you paid'; end if;
    elsif k = 'points' then
      cost := it.points_price;
      if cost = 0 then raise exception 'That plan cannot be bought with points'; end if;
    else raise exception 'Unknown choice';
    end if;
    if (args->>'expectedCost')::int is distinct from cost then raise exception 'The price changed. Please check it again'; end if;
    bal := balance(me.id);
    if k = 'points' then
      if bal < cost then raise exception 'Not enough points yet'; end if;
      perform take_points(me.id, cost, 'Bought with points: ' || it.name);
    end if;
    nm := 'MD-' || upper(substr(new_id(),1,6));
    insert into requests (id,code,user_id,item_id,name,tier,kind,price,points,pay_method,proof,message,balance_at)
    values (new_id(), nm, me.id, it.id, it.name, it.tier, k,
      case when k = 'money' then cost else 0 end, case when k = 'money' then earned(it.price, it.tier) else cost end, method, why, msg, bal);
    return jsonb_build_object('code', nm);
  end if;

  if action = 'cancel_request' then
    perform 1 from users where id = me.id for update;
    select * into rq from requests where id = args->>'id' and user_id = me.id for update;
    if rq.id is null then raise exception 'Request not found'; end if;
    if rq.status <> 'pending' then raise exception 'This request can no longer be cancelled'; end if;
    update requests set status = 'cancelled' where id = rq.id;
    if rq.kind = 'points' then perform add_points(me.id, rq.points, 'Points returned: ' || rq.name, null); end if;
    return '{}';
  end if;

  if action = 'message_plan' then
    select * into pl from plans where id = args->>'id' and user_id = me.id for update;
    if pl.id is null then raise exception 'Plan not found'; end if;
    if pl.status = 'ended' then raise exception 'This plan has ended'; end if;
    update plans set user_msg = clip(args->>'message', 300) where id = pl.id;
    return '{}';
  end if;

  if not me.is_owner then raise exception 'Owner only'; end if;

  if action in ('edit_request','decide_request') then
    perform 1 from users where id = (select user_id from requests where id = args->>'id') for update;
    select * into rq from requests where id = args->>'id' for update;
    if rq.id is null then raise exception 'Request not found'; end if;
  end if;

  if action = 'edit_request' then
    if rq.status <> 'pending' then raise exception 'Only waiting requests can be changed'; end if;
    if args->>'itemId' is distinct from rq.item_id then
      if rq.kind = 'points' then raise exception 'Refuse a points request instead of swapping its plan'; end if;
      select * into it from items where id = args->>'itemId';
      if it.id is null then raise exception 'Plan not found'; end if;
      update requests set item_id = it.id, name = it.name, tier = it.tier, price = it.price, points = earned(it.price, it.tier) where id = rq.id;
    end if;
    update requests set owner_msg = clip(args->>'message', 300) where id = rq.id;
    return '{}';
  end if;

  if action = 'decide_request' then
    k := args->>'decision';
    if k = 'refund' then
      if rq.status <> 'confirmed' then raise exception 'Only confirmed requests can be refunded'; end if;
      update requests set status = 'refunded' where id = rq.id;
      update plans set status = 'ended', user_msg = '' where request_id = rq.id;
      if rq.kind = 'points' then
        perform add_points(rq.user_id, rq.points, 'Refund ' || rq.code, null);
      else
        left_pts := rq.points;
        for r in select id, remaining from ledger where request_id = rq.id and remaining > 0
          and (expires_at is null or expires_at > now()) for update loop
          t := least(r.remaining, left_pts);
          update ledger set remaining = remaining - t where id = r.id;
          left_pts := left_pts - t;
          insert into ledger (user_id,delta,remaining,reason) values (rq.user_id, -t, 0, 'Refund ' || rq.code);
        end loop;
        if left_pts > 0 then perform take_points(rq.user_id, left_pts, 'Refund ' || rq.code); end if;
      end if;
      return '{}';
    end if;
    if rq.status <> 'pending' then raise exception 'This request is already %', rq.status; end if;
    if k = 'confirm' then
      if args->>'expectedItemId' is distinct from rq.item_id then raise exception 'This request changed. Check it again'; end if;
      update requests set status = 'confirmed' where id = rq.id;
      insert into plans (id,user_id,request_id,name,tier) values (new_id(), rq.user_id, rq.id, rq.name, rq.tier);
      if rq.kind = 'money' and rq.points > 0 then perform add_points(rq.user_id, rq.points, 'Purchase ' || rq.code, rq.id); end if;
    elsif k = 'reject' then
      update requests set status = 'rejected' where id = rq.id;
      if rq.kind = 'points' then perform add_points(rq.user_id, rq.points, 'Points returned: ' || rq.name, null); end if;
    else raise exception 'Unknown choice';
    end if;
    return '{}';
  end if;

  if action = 'update_plan' then
    k := args->>'status';
    if k is null or k not in ('active','paused','ended') then raise exception 'Pick a status'; end if;
    update plans set status = k, owner_note = clip(args->>'note', 300),
      user_msg = case when coalesce((args->>'handled')::boolean,false) then '' else user_msg end
      where id = args->>'id';
    if not found then raise exception 'Plan not found'; end if;
    return '{}';
  end if;

  if action = 'save_item' then
    x := args->'item';
    nm := clip(x->>'name', 40);
    if nm = '' then raise exception 'Name is required'; end if;
    if coalesce(x->>'tier','') not in ('standard','pro','archer') then raise exception 'Pick a level'; end if;
    n := whole(x->>'price',0,1000000,'Price (in cents)');
    d := whole(x->>'pointsPrice',0,1000000,'Points price');
    if coalesce(x->>'id','') = '' then
      insert into items (id,name,tier,price,points_price,descr,active)
      values (new_id(), nm, x->>'tier', n, d, clip(x->>'desc',200), coalesce((x->>'active')::boolean,false));
    else
      update items set name = nm, tier = x->>'tier', price = n, points_price = d,
        descr = clip(x->>'desc',200), active = coalesce((x->>'active')::boolean,false) where id = x->>'id';
      if not found then raise exception 'Plan not found'; end if;
    end if;
    return '{}';
  end if;

  if action = 'delete_item' then
    delete from items where id = args->>'id';
    return '{}';
  end if;

  if action = 'save_settings' then
    x := args->'settings';
    foreach k in array array['standard','pro','archer'] loop
      m := nullif(x->'mult'->>k,'')::numeric;
      if m is null or not (m >= 0 and m <= 10) then raise exception 'Multipliers must be from 0 to 10'; end if;
    end loop;
    select string_agg(left(trim(p),40), ', ' order by ord) into method
      from unnest(string_to_array(clip(x->>'payMethods',200), ',')) with ordinality as q(p, ord) where trim(p) <> '';
    if method is null then raise exception 'Add at least one way to pay'; end if;
    update config set settings = jsonb_build_object(
      'siteName', coalesce(nullif(clip(x->>'siteName',24),''),'MATRIX DOCK'),
      'currency', coalesce(nullif(clip(x->>'currency',6),''),'snacks'),
      'pointsPerUnit', whole(x->>'pointsPerUnit',0,1000,'Points rate'),
      'expiryDays', whole(x->>'expiryDays',0,3650,'Expiry days'),
      'shopOpen', coalesce((x->>'shopOpen')::boolean,false),
      'payNote', clip(x->>'payNote',300),
      'payMethods', method,
      'mult', jsonb_build_object('standard',(x->'mult'->>'standard')::numeric,'pro',(x->'mult'->>'pro')::numeric,'archer',(x->'mult'->>'archer')::numeric));
    return '{}';
  end if;

  select * into u from users where id = args->>'userId' for update;
  if u.id is null then raise exception 'Member not found'; end if;

  if action = 'grant_plan' then
    select * into it from items where id = args->>'itemId';
    if it.id is null then raise exception 'Plan not found'; end if;
    insert into plans (id,user_id,name,tier) values (new_id(), u.id, it.name, it.tier);
    return '{}';
  end if;

  if action = 'adjust_points' then
    d := whole(args->>'delta',-100000,100000,'Points');
    nm := coalesce(nullif(clip(args->>'reason',80),''),'Owner adjustment');
    if d > 0 then perform add_points(u.id, d, nm, null); elsif d < 0 then perform take_points(u.id, -d, nm); end if;
    return '{}';
  end if;

  if action = 'reset_password' then
    pw := coalesce(args->>'password','');
    if length(pw) < 6 or length(pw) > 72 then raise exception 'Password must be 6-72 characters'; end if;
    update users set hash = crypt(pw, gen_salt('bf')), fails = 0, locked_until = null where id = u.id;
    delete from sessions where user_id = u.id and token_hash <> encode(digest(token,'sha256'),'hex');
    return '{}';
  end if;

  raise exception 'Unknown action';
end $$;

revoke all on all functions in schema dock from public, anon, authenticated;
revoke all on function public.dock_api(text,text,jsonb) from public;
grant execute on function public.dock_api(text,text,jsonb) to anon, authenticated;
