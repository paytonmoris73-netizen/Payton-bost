-- Crunch Social RLS checks. Run after 00_auth_stub.sql, 0001 and 0002 (see docs/BACKEND.md).
\set ON_ERROR_STOP on
grant all on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
-- a = adult creator, b = adult viewer, c = 15-year-old, d = private account
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000b1'),('00000000-0000-0000-0000-0000000000c1'),('00000000-0000-0000-0000-0000000000d1');
insert into profiles(id,username,birth_year) values ('00000000-0000-0000-0000-0000000000a1','ava',1990),('00000000-0000-0000-0000-0000000000b1','ben',1990),
  ('00000000-0000-0000-0000-0000000000c1','cal',extract(year from now())::int - 15),('00000000-0000-0000-0000-0000000000d1','dee',1990);
update profiles set private_account = true where username = 'dee';
set role authenticated;
create temp table sres(name text, ok boolean);
grant all on sres to authenticated;

-- ava posts: public, followers-only, adults-only, a Short with comments off
set request.uid='00000000-0000-0000-0000-0000000000a1';
insert into posts(id,user_id,content,kind) values ('20000000-0000-0000-0000-000000000001',auth.uid(),'Public noodle post','post');
insert into posts(id,user_id,content,visibility) values ('20000000-0000-0000-0000-000000000002',auth.uid(),'Followers only','followers');
insert into posts(id,user_id,content,audience) values ('20000000-0000-0000-0000-000000000003',auth.uid(),'Cocktail pairing','adults');
insert into posts(id,user_id,content,kind,comment_mode) values ('20000000-0000-0000-0000-000000000004',auth.uid(),'Quiet short','short','off');
do $$ begin
  begin insert into posts(user_id,content) values (auth.uid(),'Public noodle post'); insert into sres values ('duplicate post refused', false);
  exception when others then insert into sres values ('duplicate post refused', true); end;
  begin update posts set like_count = 999 where id='20000000-0000-0000-0000-000000000001'; insert into sres values ('client cannot fake like counts', false);
  exception when others then insert into sres values ('client cannot fake like counts', true); end;
end $$;
-- dee (private) posts
set request.uid='00000000-0000-0000-0000-0000000000d1';
insert into posts(id,user_id,content) values ('20000000-0000-0000-0000-000000000005',auth.uid(),'Private account post');

-- ben: sees public, not followers-only (yet), not private account
set request.uid='00000000-0000-0000-0000-0000000000b1';
insert into sres select 'public post visible', count(*)=1 from posts where id='20000000-0000-0000-0000-000000000001';
insert into sres select 'followers-only hidden from non-follower', count(*)=0 from posts where id='20000000-0000-0000-0000-000000000002';
insert into sres select 'private account hidden from non-follower', count(*)=0 from posts where id='20000000-0000-0000-0000-000000000005';
insert into sres select 'adult sees adults-only post', count(*)=1 from posts where id='20000000-0000-0000-0000-000000000003';
insert into follows values (auth.uid(),'00000000-0000-0000-0000-0000000000a1');
insert into sres select 'follower sees followers-only', count(*)=1 from posts where id='20000000-0000-0000-0000-000000000002';
do $$ begin
  begin insert into follows values (auth.uid(),'00000000-0000-0000-0000-0000000000d1'); insert into sres values ('private account needs a request', false);
  exception when others then insert into sres values ('private account needs a request', true); end;
  begin insert into comments(post_id,user_id,content) values ('20000000-0000-0000-0000-000000000004',auth.uid(),'hi'); insert into sres values ('comments off is enforced', false);
  exception when others then insert into sres values ('comments off is enforced', true); end;
end $$;
insert into follow_requests(id,requester_id,target_id) values ('30000000-0000-0000-0000-000000000001',auth.uid(),'00000000-0000-0000-0000-0000000000d1');
insert into reactions(user_id,post_id,type) values (auth.uid(),'20000000-0000-0000-0000-000000000001','helpful');
insert into comments(post_id,user_id,content) values ('20000000-0000-0000-0000-000000000001',auth.uid(),'Great tip');
insert into view_events(post_id,viewer_id,watched_ms,fraction) values ('20000000-0000-0000-0000-000000000001',auth.uid(),4000,0.95);
insert into sres select 'counters come from real rows', like_count=1 and comment_count=1 and view_count=1 and completions=1 from posts where id='20000000-0000-0000-0000-000000000001';

-- dee approves; ben then sees her post
set request.uid='00000000-0000-0000-0000-0000000000d1';
select approve_follow_request('30000000-0000-0000-0000-000000000001');
set request.uid='00000000-0000-0000-0000-0000000000b1';
insert into sres select 'approved follower sees private account', count(*)=1 from posts where id='20000000-0000-0000-0000-000000000005';
insert into sres select 'requester notified of approval', count(*)=1 from notifications where user_id=auth.uid() and type='follow';

-- cal (15): adults-only hidden, cannot be messaged by strangers
set request.uid='00000000-0000-0000-0000-0000000000c1';
insert into sres select 'minor cannot see adults-only', count(*)=0 from posts where id='20000000-0000-0000-0000-000000000003';
set request.uid='00000000-0000-0000-0000-0000000000a1';
do $$ begin
  begin perform start_thread('00000000-0000-0000-0000-0000000000c1'); insert into sres values ('strangers cannot DM a minor', false);
  exception when others then insert into sres values ('strangers cannot DM a minor', true); end;
end $$;

-- DMs: ava -> ben is a request for ben (he follows ava, so accepted); ben -> dee is a request until dee replies
set request.uid='00000000-0000-0000-0000-0000000000b1';
create temp table tid(id uuid); grant all on tid to authenticated;
insert into tid select start_thread('00000000-0000-0000-0000-0000000000a1');
insert into messages(thread_id,sender_id,body) select id, auth.uid(), 'Hi Ava' from tid;
set request.uid='00000000-0000-0000-0000-0000000000a1';
insert into sres select 'recipient reads the DM', count(*)=1 from messages where body='Hi Ava';
insert into sres select 'DM lands in requests (ava does not follow ben)', not accepted from thread_members where user_id=auth.uid() and thread_id=(select id from tid);
set request.uid='00000000-0000-0000-0000-0000000000c1';
insert into sres select 'outsiders cannot read the DM', count(*)=0 from messages where body='Hi Ava';

-- blocking hides content both ways and removes follows
set request.uid='00000000-0000-0000-0000-0000000000a1';
insert into blocks values (auth.uid(),'00000000-0000-0000-0000-0000000000b1');
set request.uid='00000000-0000-0000-0000-0000000000b1';
insert into sres select 'blocked viewer cannot see posts', count(*)=0 from posts where user_id='00000000-0000-0000-0000-0000000000a1';
insert into sres select 'block removed the follow', count(*)=0 from follows where follower_id=auth.uid() and following_id='00000000-0000-0000-0000-0000000000a1';
do $$ begin
  begin insert into messages(thread_id,sender_id,body) select id, auth.uid(), 'still there?' from tid; insert into sres values ('blocked user cannot DM', false);
  exception when others then insert into sres values ('blocked user cannot DM', true); end;
end $$;

-- stories: 24h for others, archive for owner
set request.uid='00000000-0000-0000-0000-0000000000d1';
insert into stories(user_id,caption,created_at) values (auth.uid(),'old',now() - interval '2 days'),(auth.uid(),'fresh',now());
insert into sres select 'owner keeps story archive', count(*)=2 from stories where user_id=auth.uid();
set request.uid='00000000-0000-0000-0000-0000000000b1';
insert into sres select 'followers see only live stories', count(*)=1 from stories where user_id='00000000-0000-0000-0000-0000000000d1';
set request.uid='00000000-0000-0000-0000-0000000000c1';
insert into sres select 'non-followers cannot see private account stories', count(*)=0 from stories where user_id='00000000-0000-0000-0000-0000000000d1';

-- private data stays private
insert into sres select 'watch history is private', count(*)=0 from watch_history;
insert into sres select 'drafts are private', count(*)=0 from drafts;
select * from sres order by 1;
select count(*) filter (where not ok) as failures from sres;
