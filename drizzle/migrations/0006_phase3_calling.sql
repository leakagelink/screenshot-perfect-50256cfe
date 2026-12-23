-- Phase 3: audio and video calling. Prepared while Lovable Cloud was paused; apply byte for byte.
-- Billing policy: nothing is charged while ringing. Once both people are connected, each started
-- minute is charged at its start (bonus coins first), using server timestamps only. A call shorter
-- than the grace period is refunded in full. Each minute can be charged once (unique per call).

-- ---------- settings (drafts the owner confirms) ----------
insert into public.admin_settings (key, value, is_public) values
  ('call_audio_coins_per_minute', '9', true),
  ('call_video_coins_per_minute', '60', true),
  ('call_creator_share_pct', '50', true),
  ('call_grace_seconds', '10', true),
  ('call_min_age', '18', true)
on conflict (key) do nothing;

create or replace function public.admin_set_setting(_key text, _value jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare _n numeric;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  if _key in ('gift_creator_share_pct','earning_coin_value_paise','min_withdrawal_coins','video_coins_per_1000_views','monthly_upload_limit',
              'call_audio_coins_per_minute','call_video_coins_per_minute','call_creator_share_pct','call_grace_seconds','call_min_age') then
    if jsonb_typeof(_value) <> 'number' then raise exception 'Enter a number'; end if;
    _n := (_value #>> '{}')::numeric;
    if _n <> trunc(_n) and _key not in ('gift_creator_share_pct','call_creator_share_pct') then raise exception 'Enter a whole number'; end if;
    if (_key in ('gift_creator_share_pct','call_creator_share_pct') and (_n < 0 or _n > 100))
       or (_key = 'earning_coin_value_paise' and (_n < 1 or _n > 100000))
       or (_key = 'min_withdrawal_coins' and (_n < 1 or _n > 100000000))
       or (_key = 'video_coins_per_1000_views' and (_n < 0 or _n > 100000))
       or (_key = 'monthly_upload_limit' and (_n < 0 or _n > 10000))
       or (_key in ('call_audio_coins_per_minute','call_video_coins_per_minute') and (_n < 1 or _n > 100000))
       or (_key = 'call_grace_seconds' and (_n < 0 or _n > 59))
       or (_key = 'call_min_age' and (_n < 13 or _n > 30)) then
      raise exception 'That value is out of range';
    end if;
  end if;
  update public.admin_settings set value = _value, updated_by = auth.uid(), updated_at = now() where key = _key;
  if not found then raise exception 'Unknown setting'; end if;
  insert into public.moderation_actions (actor_id, action, target_type, target_id, note)
  values (auth.uid(), 'setting_changed', 'setting', _key, _value::text);
end $$;

-- ---------- tables ----------
create table public.creator_call_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  audio_enabled boolean not null default false,
  video_enabled boolean not null default false,
  availability text not null default 'offline' check (availability in ('available','busy','offline')),
  min_balance_coins integer not null default 0 check (min_balance_coins between 0 and 100000),
  updated_at timestamptz not null default now()
);

create table public.call_blocks (
  creator_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (creator_id, blocked_id),
  check (creator_id <> blocked_id)
);
create index call_blocks_blocked_idx on public.call_blocks (blocked_id);

create table public.call_sessions (
  id uuid primary key default gen_random_uuid(),
  caller_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('audio','video')),
  status text not null default 'ringing' check (status in ('ringing','accepted','active','ended','rejected','cancelled','missed','failed')),
  rate_per_minute integer not null check (rate_per_minute > 0),
  creator_share_pct numeric not null check (creator_share_pct between 0 and 100),
  room_name text not null unique,
  answered_at timestamptz,
  connected_at timestamptz,
  last_seen_at timestamptz,
  ended_at timestamptz,
  ended_by uuid,
  end_reason text,
  billed_minutes integer not null default 0 check (billed_minutes >= 0),
  coins_charged bigint not null default 0 check (coins_charged >= 0),
  creator_earned bigint not null default 0 check (creator_earned >= 0),
  refunded boolean not null default false,
  created_at timestamptz not null default now(),
  check (caller_id <> creator_id)
);
create index call_sessions_caller_idx on public.call_sessions (caller_id, created_at desc);
create index call_sessions_creator_idx on public.call_sessions (creator_id, created_at desc);
create index call_sessions_created_idx on public.call_sessions (created_at desc);
-- One live call per person on each side: this is what makes a creator "busy".
create unique index call_sessions_live_caller_uidx on public.call_sessions (caller_id) where status in ('ringing','accepted','active');
create unique index call_sessions_live_creator_uidx on public.call_sessions (creator_id) where status in ('ringing','accepted','active');

create table public.call_transactions (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references public.call_sessions(id) on delete cascade,
  payer_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'charge' check (kind in ('charge','refund')),
  minute_no integer not null check (minute_no > 0),
  coins integer not null check (coins > 0),
  from_bonus integer not null check (from_bonus >= 0),
  from_coins integer not null check (from_coins >= 0),
  creator_earning integer not null check (creator_earning >= 0),
  created_at timestamptz not null default now(),
  unique (call_id, minute_no, kind)
);
create index call_transactions_payer_idx on public.call_transactions (payer_id, created_at desc);
create index call_transactions_creator_idx on public.call_transactions (creator_id, created_at desc);
create trigger call_transactions_immutable before update or delete on public.call_transactions
  for each row execute function public.tg_immutable();

create table public.calling_packages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  coins integer not null check (coins > 0),
  price_paise integer not null check (price_paise >= 100),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index calling_packages_sort_idx on public.calling_packages (sort_order);
insert into public.calling_packages (name, coins, price_paise, sort_order) values
  ('Mini', 100, 7900, 1),
  ('Basic', 500, 37900, 2),
  ('Popular', 1000, 72900, 3),
  ('Premium', 2500, 174900, 4),
  ('Ultimate', 5000, 339900, 5);
create trigger calling_packages_audit after insert or update on public.calling_packages
  for each row execute function public.tg_audit_catalog();

-- Calling packs are bought through the same verified payment path as coin packs.
alter table public.payment_transactions add column calling_package_id uuid references public.calling_packages(id) on delete set null;
create index payment_transactions_calling_package_idx on public.payment_transactions (calling_package_id);
alter table public.payment_transactions drop constraint payment_transactions_purpose_check;
alter table public.payment_transactions add constraint payment_transactions_purpose_check
  check (purpose in ('coin_package','membership','calling_package'));

alter table public.earnings add column call_session_id uuid references public.call_sessions(id) on delete set null;
create unique index earnings_call_uidx on public.earnings (call_session_id) where call_session_id is not null;

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in ('video','post','comment','user','call'));

-- ---------- grants and access ----------
grant select on public.creator_call_settings, public.call_blocks, public.call_sessions, public.call_transactions,
  public.calling_packages to authenticated;
grant insert (creator_id, blocked_id) on public.call_blocks to authenticated;
grant delete on public.call_blocks to authenticated;
grant insert (name, coins, price_paise, is_active, sort_order) on public.calling_packages to authenticated;
grant update (name, coins, price_paise, is_active, sort_order) on public.calling_packages to authenticated;
grant all on public.creator_call_settings, public.call_blocks, public.call_sessions, public.call_transactions,
  public.calling_packages to service_role;

alter table public.creator_call_settings enable row level security;
alter table public.call_blocks enable row level security;
alter table public.call_sessions enable row level security;
alter table public.call_transactions enable row level security;
alter table public.calling_packages enable row level security;

create policy "creator_call_settings_select" on public.creator_call_settings for select to authenticated using (true);
create policy "call_blocks_select" on public.call_blocks for select to authenticated
  using (creator_id = (select auth.uid()) or (select public.is_admin()));
create policy "call_blocks_insert" on public.call_blocks for insert to authenticated
  with check (creator_id = (select auth.uid()) and (select public.is_active_user()));
create policy "call_blocks_delete" on public.call_blocks for delete to authenticated using (creator_id = (select auth.uid()));
create policy "call_sessions_select" on public.call_sessions for select to authenticated
  using (caller_id = (select auth.uid()) or creator_id = (select auth.uid()) or (select public.is_admin()));
create policy "call_transactions_select" on public.call_transactions for select to authenticated
  using (payer_id = (select auth.uid()) or creator_id = (select auth.uid()) or (select public.is_admin()));
create policy "calling_packages_select" on public.calling_packages for select to authenticated using (is_active or (select public.is_admin()));
create policy "calling_packages_insert" on public.calling_packages for insert to authenticated with check ((select public.is_admin()));
create policy "calling_packages_update" on public.calling_packages for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- payment fulfilment now also covers calling packs ----------
create or replace function public._fulfil_payment(_payment_id uuid, _provider_payment_id text)
returns boolean language plpgsql security definer set search_path = public as $$
declare _p public.payment_transactions; _mid uuid;
begin
  update public.payment_transactions
    set status = 'paid', paid_at = now(), failure_reason = null,
        provider_payment_id = coalesce(_provider_payment_id, provider_payment_id)
    where id = _payment_id and status in ('created','failed')
    returning * into _p;
  if not found then return false; end if;
  if _p.purpose in ('coin_package','calling_package') then
    perform public._ledger(_p.user_id, 'coins', _p.coins, 'recharge', 'recharge', 'Bought ' || _p.item_name, 'payment', _p.id, 'pay:' || _p.id || ':coins');
    perform public._ledger(_p.user_id, 'bonus_coins', _p.bonus_coins, 'recharge', 'recharge_bonus', 'Bonus with ' || _p.item_name, 'payment', _p.id, 'pay:' || _p.id || ':bonus');
  else
    _mid := public._grant_membership(_p.user_id, _p.membership_plan_id, _p.duration_days, _p.id, null);
    perform public._ledger(_p.user_id, 'bonus_coins', _p.bonus_coins, 'membership_bonus', 'membership_bonus', _p.item_name || ' bonus coins', 'payment', _p.id, 'pay:' || _p.id || ':bonus');
  end if;
  return true;
end $$;
revoke execute on function public._fulfil_payment(uuid, text) from public, anon, authenticated;
grant execute on function public._fulfil_payment(uuid, text) to service_role;

-- ---------- internal helpers ----------
create or replace function public._call_age_ok(_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profile_private
    where user_id = _user
      and date_of_birth <= (current_date - make_interval(years => public.setting_number('call_min_age', 18)::integer))::date)
$$;

-- Charges every minute that has started by _at and is not yet charged. Returns false when the
-- caller cannot pay for the next minute. _final bills only minutes actually used (call is over).
create or replace function public._call_bill(_id uuid, _at timestamptz, _final boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare c public.call_sessions; w public.wallets; _secs numeric; _due integer; _n integer; _fb bigint; _fc bigint; _earn integer;
begin
  select * into c from public.call_sessions where id = _id for update;
  if c.connected_at is null then return true; end if;
  _secs := greatest(extract(epoch from (_at - c.connected_at)), 0);
  _due := case when _final then greatest(ceil(_secs / 60.0)::integer, 1) else floor(_secs / 60.0)::integer + 1 end;
  while c.billed_minutes < _due loop
    _n := c.billed_minutes + 1;
    insert into public.wallets (user_id) values (c.caller_id) on conflict do nothing;
    select * into w from public.wallets where user_id = c.caller_id for update;
    if w.coins + w.bonus_coins < c.rate_per_minute then return false; end if;
    _fb := least(w.bonus_coins, c.rate_per_minute);
    _fc := c.rate_per_minute - _fb;
    _earn := floor(c.rate_per_minute * c.creator_share_pct / 100);
    insert into public.call_transactions (call_id, payer_id, creator_id, kind, minute_no, coins, from_bonus, from_coins, creator_earning)
    values (c.id, c.caller_id, c.creator_id, 'charge', _n, c.rate_per_minute, _fb, _fc, _earn);
    perform public._ledger(c.caller_id, 'bonus_coins', -_fb, 'calling', 'call_minute', initcap(c.kind) || ' call, minute ' || _n, 'call_session', c.id, 'call:' || c.id || ':m' || _n || ':bonus');
    perform public._ledger(c.caller_id, 'coins', -_fc, 'calling', 'call_minute', initcap(c.kind) || ' call, minute ' || _n, 'call_session', c.id, 'call:' || c.id || ':m' || _n || ':coins');
    update public.call_sessions set billed_minutes = _n, coins_charged = coins_charged + c.rate_per_minute,
      creator_earned = creator_earned + _earn where id = c.id;
    c.billed_minutes := _n;
  end loop;
  return true;
end $$;

-- Closes a call. A connected call is billed up to _at, refunded if it was shorter than the grace
-- period, and otherwise the creator's share is recorded as pending earnings.
create or replace function public._call_finish(_id uuid, _status text, _reason text, _by uuid, _at timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare c public.call_sessions; t record; _secs numeric; _grace numeric := public.setting_number('call_grace_seconds', 0);
begin
  select * into c from public.call_sessions where id = _id for update;
  if not found or c.status not in ('ringing','accepted','active') then return; end if;
  if c.status = 'active' then
    perform public._call_bill(c.id, _at, true);
    select * into c from public.call_sessions where id = _id;
    _secs := greatest(extract(epoch from (_at - c.connected_at)), 0);
    if _secs < _grace and c.billed_minutes > 0 then
      for t in select * from public.call_transactions where call_id = c.id and kind = 'charge' order by minute_no loop
        insert into public.call_transactions (call_id, payer_id, creator_id, kind, minute_no, coins, from_bonus, from_coins, creator_earning)
        values (c.id, c.caller_id, c.creator_id, 'refund', t.minute_no, t.coins, t.from_bonus, t.from_coins, 0);
        perform public._ledger(c.caller_id, 'bonus_coins', t.from_bonus, 'refund', 'call_refund', 'Call ended right away: refunded', 'call_session', c.id, 'call:' || c.id || ':r' || t.minute_no || ':bonus');
        perform public._ledger(c.caller_id, 'coins', t.from_coins, 'refund', 'call_refund', 'Call ended right away: refunded', 'call_session', c.id, 'call:' || c.id || ':r' || t.minute_no || ':coins');
      end loop;
      update public.call_sessions set refunded = true, coins_charged = 0, creator_earned = 0 where id = c.id;
    elsif c.creator_earned > 0 then
      insert into public.earnings (creator_id, source, amount, call_session_id)
      values (c.creator_id, c.kind || '_call', c.creator_earned, c.id);
      perform public._ledger(c.creator_id, 'earnings_pending', c.creator_earned, 'creator_earnings', 'call_earning',
        initcap(c.kind) || ' call earnings', 'call_session', c.id, 'call:' || c.id || ':earn');
    end if;
    update public.call_sessions set status = 'ended', ended_at = _at, ended_by = _by, end_reason = _reason where id = c.id;
  else
    update public.call_sessions set status = _status, ended_at = _at, ended_by = _by, end_reason = _reason where id = c.id;
  end if;
end $$;

-- Closes calls that were left hanging: unanswered rings, calls that never connected, and
-- connected calls nobody has confirmed for a while (billed only up to the last confirmed moment).
create or replace function public._call_expire(_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select * from public.call_sessions
    where (caller_id = _user or creator_id = _user) and status in ('ringing','accepted','active') loop
    if r.status = 'ringing' and r.created_at < now() - interval '45 seconds' then
      perform public._call_finish(r.id, 'missed', 'no_answer', null, now());
    elsif r.status = 'accepted' and r.answered_at < now() - interval '45 seconds' then
      perform public._call_finish(r.id, 'failed', 'not_connected', null, now());
    elsif r.status = 'active' and r.last_seen_at < now() - interval '45 seconds' then
      perform public._call_finish(r.id, 'ended', 'disconnected', null, r.last_seen_at);
    end if;
  end loop;
end $$;

-- Called only by trusted server code, which asks the call provider who is really in the room.
create or replace function public._call_sync(_id uuid, _caller_present boolean, _creator_present boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.call_sessions; w public.wallets; _both boolean := coalesce(_caller_present, false) and coalesce(_creator_present, false);
begin
  select * into c from public.call_sessions where id = _id for update;
  if not found then raise exception 'Call not found'; end if;
  if c.status = 'ringing' and c.created_at < now() - interval '45 seconds' then
    perform public._call_finish(c.id, 'missed', 'no_answer', null, now());
  elsif c.status = 'accepted' then
    if _both then
      update public.call_sessions set status = 'active', connected_at = now(), last_seen_at = now() where id = c.id;
      if not public._call_bill(c.id, now(), false) then
        perform public._call_finish(c.id, 'ended', 'insufficient_balance', null, now());
      end if;
    elsif c.answered_at < now() - interval '45 seconds' then
      perform public._call_finish(c.id, 'failed', 'not_connected', null, now());
    end if;
  elsif c.status = 'active' then
    if _both then
      update public.call_sessions set last_seen_at = now() where id = c.id;
      if not public._call_bill(c.id, now(), false) then
        perform public._call_finish(c.id, 'ended', 'insufficient_balance', null, now());
      end if;
    elsif c.last_seen_at < now() - interval '20 seconds' then
      perform public._call_finish(c.id, 'ended', 'disconnected', null, c.last_seen_at);
    end if;
  end if;
  select * into c from public.call_sessions where id = _id;
  select * into w from public.wallets where user_id = c.caller_id;
  return jsonb_build_object('id', c.id, 'status', c.status, 'kind', c.kind, 'room_name', c.room_name,
    'caller_id', c.caller_id, 'creator_id', c.creator_id, 'rate_per_minute', c.rate_per_minute,
    'connected_at', c.connected_at, 'ended_at', c.ended_at, 'end_reason', c.end_reason,
    'billed_minutes', c.billed_minutes, 'coins_charged', c.coins_charged, 'refunded', c.refunded,
    'caller_balance', coalesce(w.coins, 0) + coalesce(w.bonus_coins, 0), 'server_now', now());
end $$;

revoke execute on function public._call_age_ok(uuid) from public, anon, authenticated;
revoke execute on function public._call_bill(uuid, timestamptz, boolean) from public, anon, authenticated;
revoke execute on function public._call_finish(uuid, text, text, uuid, timestamptz) from public, anon, authenticated;
revoke execute on function public._call_expire(uuid) from public, anon, authenticated;
revoke execute on function public._call_sync(uuid, boolean, boolean) from public, anon, authenticated;
grant execute on function public._call_sync(uuid, boolean, boolean) to service_role;

-- ---------- member actions ----------
create or replace function public.set_call_settings(_audio boolean, _video boolean, _availability text, _min_balance integer)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid();
begin
  if not exists (select 1 from public.profiles where id = _uid and is_creator and status = 'active' and onboarded and not is_sample) then
    raise exception 'Only active creators can take calls';
  end if;
  if not public._call_age_ok(_uid) then
    raise exception 'You must be at least % to take calls', public.setting_number('call_min_age', 18)::integer;
  end if;
  if _availability not in ('available','busy','offline') then raise exception 'Choose available, busy or offline'; end if;
  if _min_balance is null or _min_balance < 0 or _min_balance > 100000 then raise exception 'Enter a minimum balance between 0 and 100,000 coins'; end if;
  insert into public.creator_call_settings (user_id, audio_enabled, video_enabled, availability, min_balance_coins)
  values (_uid, coalesce(_audio, false), coalesce(_video, false), _availability, _min_balance)
  on conflict (user_id) do update set audio_enabled = excluded.audio_enabled, video_enabled = excluded.video_enabled,
    availability = excluded.availability, min_balance_coins = excluded.min_balance_coins, updated_at = now();
end $$;

create or replace function public.start_call(_creator_id uuid, _kind text)
returns uuid language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); s public.creator_call_settings; w public.wallets; _rate integer; _need bigint; _id uuid := gen_random_uuid();
begin
  if _uid is null or not public.is_active_user() then raise exception 'Your account cannot make calls right now'; end if;
  if _kind not in ('audio','video') then raise exception 'Choose an audio or video call'; end if;
  if _creator_id = _uid then raise exception 'You cannot call yourself'; end if;
  if not public._call_age_ok(_uid) then
    raise exception 'You must be at least % to make calls', public.setting_number('call_min_age', 18)::integer;
  end if;
  if not exists (select 1 from public.profiles where id = _creator_id and is_creator and status = 'active' and not is_sample) then
    raise exception 'This creator cannot take calls';
  end if;
  if exists (select 1 from public.call_blocks where creator_id = _creator_id and blocked_id = _uid) then
    raise exception 'This creator is not available for calls';
  end if;
  perform public._call_expire(_uid);
  perform public._call_expire(_creator_id);
  select * into s from public.creator_call_settings where user_id = _creator_id;
  if not found or (_kind = 'audio' and not s.audio_enabled) or (_kind = 'video' and not s.video_enabled) then
    raise exception 'This creator does not take % calls', _kind;
  end if;
  if s.availability <> 'available' then raise exception 'This creator is % right now', s.availability; end if;
  if exists (select 1 from public.call_sessions where status in ('ringing','accepted','active')
             and (caller_id in (_uid, _creator_id) or creator_id in (_uid, _creator_id))) then
    raise exception 'The line is busy. Please try again in a moment';
  end if;
  _rate := public.setting_number(case _kind when 'audio' then 'call_audio_coins_per_minute' else 'call_video_coins_per_minute' end, 0)::integer;
  if _rate < 1 then raise exception 'Calls are not available right now'; end if;
  _need := greatest(_rate, s.min_balance_coins);
  select * into w from public.wallets where user_id = _uid;
  if coalesce(w.coins, 0) + coalesce(w.bonus_coins, 0) < _need then
    raise exception 'You need at least % coins to start this call', _need;
  end if;
  begin
    insert into public.call_sessions (id, caller_id, creator_id, kind, rate_per_minute, creator_share_pct, room_name)
    values (_id, _uid, _creator_id, _kind, _rate, public.setting_number('call_creator_share_pct', 0), 'call-' || _id);
  exception when unique_violation then
    raise exception 'The line is busy. Please try again in a moment';
  end;
  return _id;
end $$;

create or replace function public.respond_call(_id uuid, _accept boolean)
returns text language plpgsql security definer set search_path = public as $$
declare c public.call_sessions;
begin
  select * into c from public.call_sessions where id = _id and creator_id = auth.uid() for update;
  if not found then raise exception 'Call not found'; end if;
  if c.status <> 'ringing' then return c.status; end if;
  if c.created_at < now() - interval '45 seconds' then
    perform public._call_finish(c.id, 'missed', 'no_answer', null, now());
    return 'missed';
  end if;
  if _accept then
    if not public.is_active_user() then raise exception 'Your account cannot take calls right now'; end if;
    update public.call_sessions set status = 'accepted', answered_at = now() where id = c.id;
    return 'accepted';
  end if;
  perform public._call_finish(c.id, 'rejected', 'declined', auth.uid(), now());
  return 'rejected';
end $$;

-- Either person can hang up. Ringing: no charge. Connected: billed to this moment on the server clock.
create or replace function public.end_call(_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c public.call_sessions; _uid uuid := auth.uid();
begin
  select * into c from public.call_sessions where id = _id and (caller_id = _uid or creator_id = _uid) for update;
  if not found then raise exception 'Call not found'; end if;
  if c.status = 'ringing' then
    perform public._call_finish(c.id, case when _uid = c.caller_id then 'cancelled' else 'rejected' end,
      case when _uid = c.caller_id then 'cancelled' else 'declined' end, _uid, now());
  elsif c.status = 'accepted' then
    perform public._call_finish(c.id, 'failed', 'hung_up_before_connecting', _uid, now());
  elsif c.status = 'active' then
    perform public._call_finish(c.id, 'ended', 'hung_up', _uid, now());
  end if;
  select status into c.status from public.call_sessions where id = _id;
  return c.status;
end $$;

-- ---------- reports ----------
create or replace function public.creator_call_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'audio_earned', coalesce(sum(creator_earned) filter (where kind = 'audio'), 0),
    'video_earned', coalesce(sum(creator_earned) filter (where kind = 'video'), 0),
    'coins_charged', coalesce(sum(coins_charged), 0),
    'commission', coalesce(sum(coins_charged - creator_earned), 0),
    'total_minutes', coalesce(sum(billed_minutes), 0),
    'completed_calls', count(*),
    'avg_seconds', coalesce(round(avg(extract(epoch from (ended_at - connected_at)))), 0))
  from public.call_sessions
  where creator_id = auth.uid() and status = 'ended' and not refunded and connected_at is not null
$$;

create or replace function public.admin_call_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'live_calls', (select count(*) from public.call_sessions where status in ('ringing','accepted','active')),
    'completed_calls', (select count(*) from public.call_sessions where status = 'ended' and not refunded),
    'missed_or_declined', (select count(*) from public.call_sessions where status in ('missed','rejected','cancelled','failed')),
    'total_minutes', (select coalesce(sum(billed_minutes), 0) from public.call_sessions where status = 'ended' and not refunded),
    'coins_charged', (select coalesce(sum(coins_charged), 0) from public.call_sessions where status = 'ended'),
    'creator_earned', (select coalesce(sum(creator_earned), 0) from public.call_sessions where status = 'ended'),
    'refunded_calls', (select count(*) from public.call_sessions where refunded),
    'creators_available', (select count(*) from public.creator_call_settings where availability = 'available' and (audio_enabled or video_enabled)),
    'open_call_reports', (select count(*) from public.reports where target_type = 'call' and status = 'open'));
end $$;

create or replace function public.admin_end_call(_id uuid, _note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  perform public._call_finish(_id, 'failed', 'ended_by_admin', auth.uid(), now());
  insert into public.moderation_actions (actor_id, action, target_type, target_id, note)
  values (auth.uid(), 'call_ended', 'call', _id::text, left(coalesce(_note, ''), 500));
end $$;

revoke execute on function public.set_call_settings(boolean, boolean, text, integer) from public, anon;
revoke execute on function public.start_call(uuid, text) from public, anon;
revoke execute on function public.respond_call(uuid, boolean) from public, anon;
revoke execute on function public.end_call(uuid) from public, anon;
revoke execute on function public.creator_call_stats() from public, anon;
revoke execute on function public.admin_call_stats() from public, anon;
revoke execute on function public.admin_end_call(uuid, text) from public, anon;
grant execute on function public.set_call_settings(boolean, boolean, text, integer) to authenticated;
grant execute on function public.start_call(uuid, text) to authenticated;
grant execute on function public.respond_call(uuid, boolean) to authenticated;
grant execute on function public.end_call(uuid) to authenticated;
grant execute on function public.creator_call_stats() to authenticated;
grant execute on function public.admin_call_stats() to authenticated;
grant execute on function public.admin_end_call(uuid, text) to authenticated;
