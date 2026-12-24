-- Local throwaway database only: seeds test members and moves call clocks. Never run on the app's database.
\set ON_ERROR_STOP 1
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-0000000000a0','admin@x.t'),('00000000-0000-0000-0000-0000000000c1','creator@x.t'),
 ('00000000-0000-0000-0000-0000000000f1','fan@x.t'),('00000000-0000-0000-0000-0000000000f2','fan2@x.t'),('00000000-0000-0000-0000-0000000000f3','kid@x.t');
insert into public.profiles (id) select id from auth.users on conflict do nothing;
update public.profiles set onboarded = true, status = 'active', username = 'u' || right(id::text, 2);
update public.profiles set is_creator = true where id = '00000000-0000-0000-0000-0000000000c1';
insert into public.profile_private (user_id, date_of_birth) select id, date '1995-01-01' from public.profiles on conflict do nothing;
update public.profile_private set date_of_birth = current_date - 15*365 where user_id = '00000000-0000-0000-0000-0000000000f3';
select public._ledger('00000000-0000-0000-0000-0000000000f1','coins',100,'adjustment','t','t',null,null,'seed1');
select public._ledger('00000000-0000-0000-0000-0000000000f1','bonus_coins',5,'adjustment','t','t',null,null,'seed2');
select public._ledger('00000000-0000-0000-0000-0000000000f2','coins',9,'adjustment','t','t',null,null,'seed3');
select public._ledger('00000000-0000-0000-0000-0000000000f3','coins',500,'adjustment','t','t',null,null,'seed4');

create function pg_temp.fails(_sql text, _like text) returns void language plpgsql as $$
begin
  begin execute _sql; exception when others then
    if sqlerrm not ilike '%' || _like || '%' then raise exception 'wrong error for [%]: %', _sql, sqlerrm; end if; return; end;
  raise exception 'expected failure: %', _sql;
end $$;
create function pg_temp.eq(_what text, _got anyelement, _want anyelement) returns void language plpgsql as $$
begin if _got is distinct from _want then raise exception 'FAIL %: got % want %', _what, _got, _want; end if; raise notice 'ok  %', _what; end $$;
create function pg_temp.bal(_u uuid) returns bigint language sql as $$ select coins + bonus_coins from public.wallets where user_id = _u $$;

do $$
declare C uuid := '00000000-0000-0000-0000-0000000000c1'; F uuid := '00000000-0000-0000-0000-0000000000f1';
  F2 uuid := '00000000-0000-0000-0000-0000000000f2'; K uuid := '00000000-0000-0000-0000-0000000000f3'; _id uuid; _j jsonb;
begin
  -- creator has not switched calls on
  perform set_config('test.uid', F::text, false);
  perform pg_temp.fails(format('select public.start_call(%L, %L)', C, 'audio'), 'does not take audio');
  perform pg_temp.fails(format('select public.set_call_settings(true,true,%L,0)', 'available'), 'Only active creators');
  perform set_config('test.uid', C::text, false);
  perform public.set_call_settings(true, false, 'offline', 0);
  perform set_config('test.uid', F::text, false);
  perform pg_temp.fails(format('select public.start_call(%L, %L)', C, 'audio'), 'offline');
  perform set_config('test.uid', C::text, false);
  perform public.set_call_settings(true, false, 'available', 0);
  perform set_config('test.uid', F::text, false);
  perform pg_temp.fails(format('select public.start_call(%L, %L)', C, 'video'), 'does not take video');
  perform pg_temp.fails(format('select public.start_call(%L, %L)', F, 'audio'), 'yourself');
  perform set_config('test.uid', K::text, false);
  perform pg_temp.fails(format('select public.start_call(%L, %L)', C, 'audio'), 'at least 18');

  -- ring then decline: nothing charged
  perform set_config('test.uid', F::text, false);
  _id := public.start_call(C, 'audio');
  perform pg_temp.eq('ringing costs nothing', pg_temp.bal(F), 105::bigint);
  perform pg_temp.fails(format('insert into call_sessions (caller_id, creator_id, kind, rate_per_minute, creator_share_pct, room_name) values (%L, %L, %L, 9, 50, %L)', C, F, 'audio', 'cross-role-test'), 'busy');
  perform set_config('test.uid', F2::text, false);
  perform pg_temp.fails(format('select public.start_call(%L, %L)', C, 'audio'), 'busy');
  perform pg_temp.fails(format('select public.respond_call(%L, true)', _id), 'not found');
  perform set_config('test.uid', C::text, false);
  perform pg_temp.eq('decline', public.respond_call(_id, false), 'rejected');
  perform pg_temp.eq('declined call costs nothing', pg_temp.bal(F), 105::bigint);
  perform pg_temp.eq('no charge rows', (select count(*) from call_transactions), 0::bigint);

  -- accepted but not yet connected: no charge; connected: minute 1, bonus coins first
  perform set_config('test.uid', F::text, false);
  _id := public.start_call(C, 'audio');
  perform set_config('test.uid', C::text, false);
  perform pg_temp.eq('accept', public.respond_call(_id, true), 'accepted');
  _j := public._call_sync(_id, true, false);
  perform pg_temp.eq('waiting for both: not billed', pg_temp.bal(F), 105::bigint);
  _j := public._call_sync(_id, true, true);
  perform pg_temp.eq('connected', _j->>'status', 'active');
  perform pg_temp.eq('minute 1 charged at 9 coins', pg_temp.bal(F), 96::bigint);
  perform pg_temp.eq('bonus spent first', (select bonus_coins from wallets where user_id = F), 0::bigint);
  _j := public._call_sync(_id, true, true); _j := public._call_sync(_id, true, true);
  perform pg_temp.eq('repeat checks do not double charge', pg_temp.bal(F), 96::bigint);
  update call_sessions set connected_at = now() - interval '130 seconds' where id = _id;
  _j := public._call_sync(_id, true, true);
  perform pg_temp.eq('3 started minutes', pg_temp.bal(F), 78::bigint);
  perform set_config('test.uid', F::text, false);
  perform pg_temp.eq('hang up', public.end_call(_id), 'ended');
  perform pg_temp.eq('final bill is 3 minutes', (select coins_charged from call_sessions where id = _id), 27::bigint);
  perform pg_temp.eq('creator share 50% of 9 rounded down x3', (select creator_earned from call_sessions where id = _id), 12::bigint);
  perform pg_temp.eq('creator earning is pending', (select earnings_pending from wallets where user_id = C), 12::bigint);
  perform pg_temp.eq('earning row', (select source || ':' || status from earnings where call_session_id = _id), 'audio_call:pending');
  perform pg_temp.eq('end twice is harmless', public.end_call(_id), 'ended');
  perform pg_temp.eq('balance unchanged', pg_temp.bal(F), 78::bigint);

  -- hang up at once: refunded in full, no earnings
  _id := public.start_call(C, 'audio');
  perform set_config('test.uid', C::text, false); perform public.respond_call(_id, true);
  _j := public._call_sync(_id, true, true);
  perform pg_temp.eq('charged on connect', pg_temp.bal(F), 69::bigint);
  update admin_settings set value = '0' where key = 'call_grace_seconds';
  perform public.end_call(_id);
  perform pg_temp.eq('instant drop refunded', pg_temp.bal(F), 78::bigint);
  perform pg_temp.eq('refund flagged', (select refunded from call_sessions where id = _id), true);
  update admin_settings set value = '10' where key = 'call_grace_seconds';
  perform pg_temp.eq('no earnings for refunded call', (select count(*) from earnings where call_session_id = _id), 0::bigint);

  -- balance runs out: call ends by itself after the paid minute
  perform set_config('test.uid', F2::text, false);
  _id := public.start_call(C, 'audio');
  perform set_config('test.uid', C::text, false); perform public.respond_call(_id, true);
  _j := public._call_sync(_id, true, true);
  perform pg_temp.eq('one minute paid', pg_temp.bal(F2), 0::bigint);
  update call_sessions set connected_at = now() - interval '61 seconds' where id = _id;
  _j := public._call_sync(_id, true, true);
  perform pg_temp.eq('ended when coins ran out', (_j->>'status') || ':' || (_j->>'end_reason'), 'ended:insufficient_balance');
  perform pg_temp.eq('only paid minute billed', (_j->>'billed_minutes')::int, 1);
  perform pg_temp.eq('ended at the paid minute boundary', (select extract(epoch from (ended_at - connected_at))::int from call_sessions where id = _id), 60);
  perform set_config('test.uid', F2::text, false);
  perform pg_temp.fails(format('select public.start_call(%L, %L)', C, 'audio'), 'at least 9 coins');

  -- lost connection: billed only to the last confirmed moment
  perform set_config('test.uid', F::text, false);
  _id := public.start_call(C, 'audio');
  perform set_config('test.uid', C::text, false); perform public.respond_call(_id, true);
  _j := public._call_sync(_id, true, true);
  update call_sessions set connected_at = now() - interval '200 seconds', last_seen_at = now() - interval '150 seconds' where id = _id;
  _j := public._call_sync(_id, false, true);
  perform pg_temp.eq('dropped call closed', (_j->>'status') || ':' || (_j->>'end_reason'), 'ended:disconnected');
  perform pg_temp.eq('billed 50s = 1 minute, not 4', (_j->>'billed_minutes')::int, 1);

  -- blocked caller, unanswered ring
  insert into call_blocks values (C, F);
  perform set_config('test.uid', F::text, false);
  perform pg_temp.fails(format('select public.start_call(%L, %L)', C, 'audio'), 'not available');
  delete from call_blocks;
  _id := public.start_call(C, 'audio');
  update call_sessions set created_at = now() - interval '50 seconds' where id = _id;
  perform set_config('test.uid', C::text, false);
  perform pg_temp.eq('late answer is a missed call', public.respond_call(_id, true), 'missed');

  -- phase 2 guard
  perform set_config('test.uid', '00000000-0000-0000-0000-0000000000a0', false);
  if public.is_admin() then
    perform pg_temp.fails(format('select public.admin_process_withdrawal(%L, %L, %L, %L)', gen_random_uuid(), 'paid', '', ''), 'transfer reference');
    perform pg_temp.fails($q$select public.admin_set_setting('call_creator_share_pct', '140')$q$, 'out of range');
    perform public.admin_set_setting('call_video_coins_per_minute', '60');
    raise notice 'ok  admin guards';
  else raise notice 'SKIP admin guards (first user not admin)'; end if;
end $$;

-- a signed-in member cannot touch billing directly
set role authenticated;
select set_config('test.uid', '00000000-0000-0000-0000-0000000000f1', false);
do $$ begin
  perform pg_temp.fails($q$select public._call_sync(gen_random_uuid(), true, true)$q$, 'permission denied');
  perform pg_temp.fails($q$update public.call_sessions set coins_charged = 0$q$, 'permission denied');
  perform pg_temp.fails($q$insert into public.call_sessions (caller_id, creator_id, kind, rate_per_minute, creator_share_pct, room_name) values (auth.uid(), auth.uid(), 'audio', 1, 0, 'x')$q$, 'permission denied');
  perform pg_temp.eq('member sees only own calls', (select count(*) from public.call_sessions where caller_id <> auth.uid() and creator_id <> auth.uid()), 0::bigint);
end $$;
reset role;
select status, end_reason, billed_minutes, coins_charged, creator_earned, refunded from call_sessions order by created_at, id;
