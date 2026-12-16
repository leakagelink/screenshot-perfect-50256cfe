create or replace function public.profile_total_views(_user_id uuid)
returns bigint language sql stable security invoker set search_path = public as $$
  select coalesce(sum(views_count), 0)::bigint from public.videos where user_id = _user_id and status = 'published'
$$;
revoke execute on function public.profile_total_views(uuid) from public, anon;
grant execute on function public.profile_total_views(uuid) to authenticated;