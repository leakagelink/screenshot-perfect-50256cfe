alter table public.call_sessions add column grace_seconds integer not null default 10;

create or replace function public.tg_call_session_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform 1 from public.profiles where id in (new.caller_id, new.creator_id) order by id for update;
  if exists (select 1 from public.call_sessions where status in ('ringing','accepted','active')
    and (caller_id in (new.caller_id, new.creator_id) or creator_id in (new.caller_id, new.creator_id))) then
    raise exception 'The line is busy. Please try again in a moment';
  end if;
  new.grace_seconds := public.setting_number('call_grace_seconds', 10)::integer;
  return new;
end $$;
revoke execute on function public.tg_call_session_guard() from public, anon, authenticated;
create trigger call_session_guard before insert on public.call_sessions for each row execute function public.tg_call_session_guard();

create or replace function public._call_finish(_id uuid, _status text, _reason text, _by uuid, _at timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare c public.call_sessions; t record; _secs numeric;
begin
  select * into c from public.call_sessions where id = _id for update;
  if not found or c.status not in ('ringing','accepted','active') then return; end if;
  if c.status = 'active' then
    perform public._call_bill(c.id, _at, true);
    select * into c from public.call_sessions where id = _id;
    _at := least(_at, c.connected_at + make_interval(mins => c.billed_minutes));
    _secs := greatest(extract(epoch from (_at - c.connected_at)), 0);
    if _secs < c.grace_seconds and c.billed_minutes > 0 then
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
revoke execute on function public._call_finish(uuid, text, text, uuid, timestamptz) from public, anon, authenticated;