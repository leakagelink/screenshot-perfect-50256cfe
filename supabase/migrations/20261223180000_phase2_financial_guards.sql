-- Phase 2 financial guards. Prepared while Lovable Cloud was paused; apply byte for byte.

-- A withdrawal can only be marked paid with a transfer reference; notes are length-limited.
create or replace function public.admin_process_withdrawal(_id uuid, _action text, _note text default '', _reference text default null)
returns void language plpgsql security definer set search_path = public as $$
declare _w public.creator_withdrawals; _ref text := nullif(trim(coalesce(_reference, '')), '');
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  if char_length(coalesce(_note, '')) > 500 then raise exception 'Keep the note under 500 characters'; end if;
  if _action = 'approve' then
    update public.creator_withdrawals set status = 'approved', admin_note = coalesce(_note, ''), processed_by = auth.uid(), processed_at = now()
    where id = _id and status = 'requested' returning * into _w;
  elsif _action = 'paid' then
    if _ref is null or char_length(_ref) not between 3 and 120 then
      raise exception 'Enter the transfer reference before marking this withdrawal paid';
    end if;
    update public.creator_withdrawals set status = 'paid', admin_note = coalesce(_note, ''), payout_reference = _ref,
      processed_by = auth.uid(), processed_at = now()
    where id = _id and status = 'approved' returning * into _w;
    if found then
      perform public._ledger(_w.creator_id, 'earnings_locked', -_w.coins, 'withdrawal', 'withdrawal_paid', 'Withdrawal paid out', 'withdrawal', _w.id, 'withdrawal:' || _w.id || ':paid');
    end if;
  elsif _action = 'reject' then
    update public.creator_withdrawals set status = 'rejected', admin_note = coalesce(_note, ''), processed_by = auth.uid(), processed_at = now()
    where id = _id and status in ('requested','approved') returning * into _w;
    if found then
      perform public._ledger(_w.creator_id, 'earnings_locked', -_w.coins, 'withdrawal', 'withdrawal_rejected', 'Withdrawal not approved', 'withdrawal', _w.id, 'withdrawal:' || _w.id || ':release');
      perform public._ledger(_w.creator_id, 'earnings_available', _w.coins, 'withdrawal', 'withdrawal_rejected', 'Returned to withdrawable balance', 'withdrawal', _w.id, 'withdrawal:' || _w.id || ':back');
    end if;
  else
    raise exception 'Unknown action';
  end if;
  if _w.id is null then raise exception 'This withdrawal has already been handled'; end if;
  insert into public.moderation_actions (actor_id, action, target_type, target_id, note)
  values (auth.uid(), 'withdrawal:' || _action, 'withdrawal', _id::text, coalesce(_note, ''));
end $$;

-- Two uploads at the same moment cannot both slip under the monthly limit.
create or replace function public.tg_enforce_upload_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare _limit integer := public.setting_number('monthly_upload_limit', 0)::integer; _extra integer; _used integer;
begin
  if _limit <= 0 or new.is_sample then return new; end if;
  perform 1 from public.profiles where id = new.user_id for update;
  select coalesce(max(mp.extra_uploads), 0) into _extra from public.creator_memberships m
    join public.membership_plans mp on mp.id = m.plan_id
    where m.user_id = new.user_id and m.status = 'active' and now() between m.starts_at and m.ends_at;
  select count(*) into _used from public.videos where user_id = new.user_id and created_at >= date_trunc('month', now());
  if _used >= _limit + _extra then
    raise exception 'You have reached this month''s upload limit of % videos', _limit + _extra;
  end if;
  return new;
end $$;

-- Gifts lock both wallets in the same order, so two members gifting each other cannot deadlock.
create or replace function public.send_gift(_gift_id uuid, _creator_id uuid, _video_id uuid, _key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid(); _gift public.gifts; _w public.wallets; _from_bonus bigint; _from_coins bigint;
  _earn integer; _tx uuid; _full_key text;
begin
  if _uid is null or not public.is_active_user() then raise exception 'Your account cannot send gifts right now'; end if;
  if _key is null or char_length(_key) not between 8 and 80 then raise exception 'Invalid request'; end if;
  _full_key := 'gift:' || _uid || ':' || _key;
  if not exists (select 1 from public.gift_transactions where idempotency_key = _full_key) then
    if _creator_id = _uid then raise exception 'You cannot send a gift to yourself'; end if;
    select * into _gift from public.gifts where id = _gift_id and is_active;
    if not found then raise exception 'This gift is not available'; end if;
    if not exists (select 1 from public.profiles where id = _creator_id and is_creator and status = 'active' and not is_sample) then
      raise exception 'This creator cannot receive gifts yet';
    end if;
    if _video_id is not null and not exists (select 1 from public.videos where id = _video_id and user_id = _creator_id and status = 'published') then
      raise exception 'Video not found';
    end if;
    insert into public.wallets (user_id) values (_uid), (_creator_id) on conflict do nothing;
    perform 1 from public.wallets where user_id in (_uid, _creator_id) order by user_id for update;
    select * into _w from public.wallets where user_id = _uid;
    if _w.coins + _w.bonus_coins < _gift.coin_price then raise exception 'Not enough coins'; end if;
    _from_bonus := least(_w.bonus_coins, _gift.coin_price);
    _from_coins := _gift.coin_price - _from_bonus;
    _earn := floor(_gift.coin_price * public.setting_number('gift_creator_share_pct', 0) / 100);
    begin
      insert into public.gift_transactions (sender_id, creator_id, gift_id, video_id, gift_name, gift_emoji, coins, creator_earning, idempotency_key)
      values (_uid, _creator_id, _gift.id, _video_id, _gift.name, _gift.emoji, _gift.coin_price, _earn, _full_key)
      returning id into _tx;
    exception when unique_violation then
      _tx := null; -- the same request arrived twice at once: the first one already paid
    end;
    if _tx is not null then
      perform public._ledger(_uid, 'bonus_coins', -_from_bonus, 'gifts', 'gift_sent', 'Sent a ' || _gift.name, 'gift_transaction', _tx, 'gift:' || _tx || ':bonus');
      perform public._ledger(_uid, 'coins', -_from_coins, 'gifts', 'gift_sent', 'Sent a ' || _gift.name, 'gift_transaction', _tx, 'gift:' || _tx || ':coins');
      if _earn > 0 then
        insert into public.earnings (creator_id, source, amount, video_id, gift_transaction_id)
        values (_creator_id, 'gift', _earn, _video_id, _tx);
        perform public._ledger(_creator_id, 'earnings_pending', _earn, 'creator_earnings', 'gift_earning', _gift.name || ' gift received', 'gift_transaction', _tx, 'gift:' || _tx || ':earn');
      end if;
    end if;
  end if;
  select * into _w from public.wallets where user_id = _uid;
  return jsonb_build_object('coins', _w.coins, 'bonus_coins', _w.bonus_coins);
end $$;
