create type public.app_role as enum ('user','creator','moderator','admin','super_admin');

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key,
  username text unique check (username ~ '^[a-z0-9_.]{3,24}$'),
  display_name text not null default '' check (char_length(display_name) <= 60),
  avatar_url text,
  cover_url text,
  bio text not null default '' check (char_length(bio) <= 300),
  interests text[] not null default '{}',
  creator_category text,
  creator_status text not null default 'none' check (creator_status in ('none','pending','approved','rejected')),
  is_creator boolean not null default false,
  is_verified boolean not null default false,
  onboarded boolean not null default false,
  status text not null default 'active' check (status in ('active','suspended','banned')),
  is_sample boolean not null default false,
  followers_count integer not null default 0,
  following_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_created_at_idx on public.profiles (created_at desc);
create index profiles_followers_idx on public.profiles (followers_count desc);

create table public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  date_of_birth date not null,
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table public.admin_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

create table public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_url text not null,
  thumbnail_url text,
  caption text not null default '' check (char_length(caption) <= 2200),
  music_title text check (char_length(music_title) <= 120),
  duration_seconds numeric,
  status text not null default 'published' check (status in ('published','removed')),
  is_sample boolean not null default false,
  views_count integer not null default 0,
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index videos_user_idx on public.videos (user_id, created_at desc);
create index videos_created_idx on public.videos (created_at desc);
create index videos_trending_idx on public.videos (views_count desc, likes_count desc);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'text' check (kind in ('text','photo')),
  body text not null default '' check (char_length(body) <= 5000),
  status text not null default 'published' check (status in ('published','removed')),
  is_sample boolean not null default false,
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index posts_user_idx on public.posts (user_id, created_at desc);
create index posts_created_idx on public.posts (created_at desc);
create index posts_popular_idx on public.posts (likes_count desc);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  url text not null,
  position integer not null default 0
);
create index post_media_post_idx on public.post_media (post_id, position);

create table public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(video_id, post_id) = 1),
  unique (user_id, video_id),
  unique (user_id, post_id)
);
create index likes_video_idx on public.likes (video_id);
create index likes_post_idx on public.likes (post_id);

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(video_id, post_id) = 1),
  unique (user_id, video_id),
  unique (user_id, post_id)
);
create index bookmarks_video_idx on public.bookmarks (video_id);
create index bookmarks_post_idx on public.bookmarks (post_id);
create index bookmarks_user_created_idx on public.bookmarks (user_id, created_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  status text not null default 'visible' check (status in ('visible','removed')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(video_id, post_id) = 1)
);
create index comments_video_idx on public.comments (video_id, created_at);
create index comments_post_idx on public.comments (post_id, created_at);
create index comments_parent_idx on public.comments (parent_id);
create index comments_user_idx on public.comments (user_id);

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index follows_following_idx on public.follows (following_id);

create table public.hashtags (
  id uuid primary key default gen_random_uuid(),
  tag text not null unique,
  created_at timestamptz not null default now()
);
create table public.video_hashtags (
  video_id uuid not null references public.videos(id) on delete cascade,
  hashtag_id uuid not null references public.hashtags(id) on delete cascade,
  primary key (video_id, hashtag_id)
);
create index video_hashtags_tag_idx on public.video_hashtags (hashtag_id);
create table public.post_hashtags (
  post_id uuid not null references public.posts(id) on delete cascade,
  hashtag_id uuid not null references public.hashtags(id) on delete cascade,
  primary key (post_id, hashtag_id)
);
create index post_hashtags_tag_idx on public.post_hashtags (hashtag_id);

create table public.video_views (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  view_date date not null default current_date,
  watch_seconds numeric not null default 0,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (video_id, viewer_id, view_date)
);
create index video_views_viewer_idx on public.video_views (viewer_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('video','post','comment','user')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 1 and 80),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index reports_status_idx on public.reports (status, created_at desc);
create index reports_reporter_idx on public.reports (reporter_id);
create index reports_target_idx on public.reports (target_type, target_id);

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null,
  action text not null,
  target_type text not null,
  target_id text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index moderation_actions_created_idx on public.moderation_actions (created_at desc);

-- ---------- grants ----------
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url, cover_url, bio, interests, creator_category) on public.profiles to authenticated;
grant select on public.profile_private to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.admin_settings to anon, authenticated;
grant select, delete on public.videos to authenticated;
grant insert (user_id, video_url, thumbnail_url, caption, music_title, duration_seconds) on public.videos to authenticated;
grant update (caption, music_title, thumbnail_url) on public.videos to authenticated;
grant select, delete on public.posts to authenticated;
grant insert (user_id, kind, body) on public.posts to authenticated;
grant update (body) on public.posts to authenticated;
grant select, insert, delete on public.post_media to authenticated;
grant select, insert, delete on public.likes to authenticated;
grant select, insert, delete on public.bookmarks to authenticated;
grant select, delete on public.comments to authenticated;
grant insert (user_id, video_id, post_id, parent_id, body) on public.comments to authenticated;
grant select, insert, delete on public.follows to authenticated;
grant select on public.hashtags, public.video_hashtags, public.post_hashtags to authenticated;
grant select on public.video_views to authenticated;
grant select on public.reports to authenticated;
grant insert (reporter_id, target_type, target_id, reason, details) on public.reports to authenticated;
grant select on public.moderation_actions to authenticated;
grant all on public.profiles, public.profile_private, public.user_roles, public.admin_settings, public.videos, public.posts,
  public.post_media, public.likes, public.bookmarks, public.comments, public.follows, public.hashtags, public.video_hashtags,
  public.post_hashtags, public.video_views, public.reports, public.moderation_actions to service_role;

-- ---------- helper functions ----------
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin','super_admin'))
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('moderator','admin','super_admin'))
$$;

create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active' and onboarded)
$$;

create or replace function public.sample_content_enabled()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select value = 'true'::jsonb from public.admin_settings where key = 'sample_content_enabled'), false)
$$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.is_active_user() from public, anon;
revoke execute on function public.sample_content_enabled() from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_staff() to authenticated, service_role;
grant execute on function public.is_active_user() to authenticated, service_role;
grant execute on function public.sample_content_enabled() to authenticated, service_role;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.user_roles enable row level security;
alter table public.admin_settings enable row level security;
alter table public.videos enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.likes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.hashtags enable row level security;
alter table public.video_hashtags enable row level security;
alter table public.post_hashtags enable row level security;
alter table public.video_views enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;

create policy "profiles_select" on public.profiles for select to authenticated
  using (not is_sample or (select public.sample_content_enabled()) or (select public.is_staff()));
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "profile_private_select_own" on public.profile_private for select to authenticated
  using (user_id = (select auth.uid()));

create policy "user_roles_select" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "admin_settings_select_anon" on public.admin_settings for select to anon using (is_public);
create policy "admin_settings_select_auth" on public.admin_settings for select to authenticated
  using (is_public or (select public.is_admin()));

create policy "videos_select" on public.videos for select to authenticated
  using ((status = 'published' and (not is_sample or (select public.sample_content_enabled())))
         or user_id = (select auth.uid()) or (select public.is_staff()));
create policy "videos_insert_own" on public.videos for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));
create policy "videos_update_own" on public.videos for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "videos_delete_own" on public.videos for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "posts_select" on public.posts for select to authenticated
  using ((status = 'published' and (not is_sample or (select public.sample_content_enabled())))
         or user_id = (select auth.uid()) or (select public.is_staff()));
create policy "posts_insert_own" on public.posts for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));
create policy "posts_update_own" on public.posts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "posts_delete_own" on public.posts for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "post_media_select" on public.post_media for select to authenticated
  using (post_id in (select id from public.posts));
create policy "post_media_insert_own" on public.post_media for insert to authenticated
  with check (post_id in (select id from public.posts where user_id = (select auth.uid())));
create policy "post_media_delete_own" on public.post_media for delete to authenticated
  using (post_id in (select id from public.posts where user_id = (select auth.uid())));

create policy "likes_select_own" on public.likes for select to authenticated using (user_id = (select auth.uid()));
create policy "likes_insert_own" on public.likes for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));
create policy "likes_delete_own" on public.likes for delete to authenticated using (user_id = (select auth.uid()));

create policy "bookmarks_select_own" on public.bookmarks for select to authenticated using (user_id = (select auth.uid()));
create policy "bookmarks_insert_own" on public.bookmarks for insert to authenticated with check (user_id = (select auth.uid()));
create policy "bookmarks_delete_own" on public.bookmarks for delete to authenticated using (user_id = (select auth.uid()));

create policy "comments_select" on public.comments for select to authenticated
  using (status = 'visible' or user_id = (select auth.uid()) or (select public.is_staff()));
create policy "comments_insert_own" on public.comments for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active_user()));
create policy "comments_delete_own" on public.comments for delete to authenticated using (user_id = (select auth.uid()));

create policy "follows_select" on public.follows for select to authenticated using (true);
create policy "follows_insert_own" on public.follows for insert to authenticated
  with check (follower_id = (select auth.uid()) and (select public.is_active_user()));
create policy "follows_delete_own" on public.follows for delete to authenticated using (follower_id = (select auth.uid()));

create policy "hashtags_select" on public.hashtags for select to authenticated using (true);
create policy "video_hashtags_select" on public.video_hashtags for select to authenticated using (true);
create policy "post_hashtags_select" on public.post_hashtags for select to authenticated using (true);

create policy "video_views_select" on public.video_views for select to authenticated
  using (viewer_id = (select auth.uid())
         or video_id in (select id from public.videos where user_id = (select auth.uid()))
         or (select public.is_staff()));

create policy "reports_select" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_staff()));
create policy "reports_insert_own" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

create policy "moderation_actions_select" on public.moderation_actions for select to authenticated
  using ((select public.is_staff()));

-- ---------- signup ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id,
          left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 60),
          new.raw_user_meta_data ->> 'avatar_url')
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if not exists (select 1 from public.user_roles where role = 'super_admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'super_admin') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.complete_onboarding(
  _username text, _display_name text, _bio text, _interests text[], _date_of_birth date, _avatar_url text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _uname text := lower(trim(coalesce(_username, '')));
  _min integer;
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  if _uname !~ '^[a-z0-9_.]{3,24}$' then
    raise exception 'Username must be 3-24 characters using letters, numbers, dots or underscores';
  end if;
  if exists (select 1 from public.profiles where username = _uname and id <> _uid) then
    raise exception 'That username is already taken';
  end if;
  select (value #>> '{}')::integer into _min from public.admin_settings where key = 'min_age';
  _min := coalesce(_min, 13);
  if _date_of_birth is null or _date_of_birth > (current_date - make_interval(years => _min))::date then
    raise exception 'You must be at least % years old to join', _min;
  end if;
  insert into public.profiles (id, username, display_name, bio, interests, avatar_url, onboarded)
  values (_uid, _uname, left(coalesce(nullif(trim(_display_name), ''), _uname), 60), left(coalesce(_bio, ''), 300),
          coalesce(_interests, '{}'), _avatar_url, true)
  on conflict (id) do update set
    username = excluded.username, display_name = excluded.display_name, bio = excluded.bio,
    interests = excluded.interests, avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    onboarded = true, updated_at = now();
  insert into public.profile_private (user_id, date_of_birth) values (_uid, _date_of_birth)
  on conflict (user_id) do update set date_of_birth = excluded.date_of_birth, updated_at = now();
end $$;

create or replace function public.request_creator(_category text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  update public.profiles set creator_status = 'pending', creator_category = left(coalesce(_category, ''), 40), updated_at = now()
  where id = auth.uid() and status = 'active' and onboarded and creator_status in ('none','rejected');
  if not found then raise exception 'A creator request is already in progress or your account is not eligible'; end if;
end $$;

-- ---------- counters ----------
create or replace function public.tg_like_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.video_id is not null then update public.videos set likes_count = likes_count + 1 where id = new.video_id;
    else update public.posts set likes_count = likes_count + 1 where id = new.post_id; end if;
    return new;
  else
    if old.video_id is not null then update public.videos set likes_count = greatest(likes_count - 1, 0) where id = old.video_id;
    else update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id; end if;
    return old;
  end if;
end $$;
create trigger likes_count_trg after insert or delete on public.likes for each row execute function public.tg_like_count();

create or replace function public.tg_comment_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.video_id is not null then update public.videos set comments_count = comments_count + 1 where id = new.video_id;
    else update public.posts set comments_count = comments_count + 1 where id = new.post_id; end if;
    return new;
  else
    if old.video_id is not null then update public.videos set comments_count = greatest(comments_count - 1, 0) where id = old.video_id;
    else update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id; end if;
    return old;
  end if;
end $$;
create trigger comments_count_trg after insert or delete on public.comments for each row execute function public.tg_comment_count();

create or replace function public.tg_follow_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set followers_count = followers_count + 1 where id = new.following_id;
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    return new;
  else
    update public.profiles set followers_count = greatest(followers_count - 1, 0) where id = old.following_id;
    update public.profiles set following_count = greatest(following_count - 1, 0) where id = old.follower_id;
    return old;
  end if;
end $$;
create trigger follows_count_trg after insert or delete on public.follows for each row execute function public.tg_follow_count();

-- ---------- hashtags from captions ----------
create or replace function public.tg_sync_video_hashtags()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.video_hashtags where video_id = new.id;
  insert into public.hashtags (tag)
    select distinct m[1] from regexp_matches(lower(new.caption), '#([a-z0-9_]{1,50})', 'g') m
    on conflict (tag) do nothing;
  insert into public.video_hashtags (video_id, hashtag_id)
    select new.id, h.id from public.hashtags h
    where h.tag in (select distinct m[1] from regexp_matches(lower(new.caption), '#([a-z0-9_]{1,50})', 'g') m)
    on conflict do nothing;
  return new;
end $$;
create trigger videos_hashtags_trg after insert or update of caption on public.videos
  for each row execute function public.tg_sync_video_hashtags();

create or replace function public.tg_sync_post_hashtags()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.post_hashtags where post_id = new.id;
  insert into public.hashtags (tag)
    select distinct m[1] from regexp_matches(lower(new.body), '#([a-z0-9_]{1,50})', 'g') m
    on conflict (tag) do nothing;
  insert into public.post_hashtags (post_id, hashtag_id)
    select new.id, h.id from public.hashtags h
    where h.tag in (select distinct m[1] from regexp_matches(lower(new.body), '#([a-z0-9_]{1,50})', 'g') m)
    on conflict do nothing;
  return new;
end $$;
create trigger posts_hashtags_trg after insert or update of body on public.posts
  for each row execute function public.tg_sync_post_hashtags();

revoke execute on function public.tg_like_count() from public, anon, authenticated;
revoke execute on function public.tg_comment_count() from public, anon, authenticated;
revoke execute on function public.tg_follow_count() from public, anon, authenticated;
revoke execute on function public.tg_sync_video_hashtags() from public, anon, authenticated;
revoke execute on function public.tg_sync_post_hashtags() from public, anon, authenticated;

-- ---------- feeds and views ----------
create or replace function public.feed_for_you(_limit integer default 6, _offset integer default 0)
returns setof public.videos language sql stable security invoker set search_path = public as $$
  select v.* from public.videos v
  where v.status = 'published'
  order by (v.likes_count * 3 + v.comments_count * 4 + v.views_count * 0.2 + 5)
           / power(extract(epoch from (now() - v.created_at)) / 3600 + 2, 1.2) desc, v.id
  limit least(greatest(_limit, 1), 20) offset greatest(_offset, 0)
$$;

create or replace function public.trending_hashtags(_limit integer default 12)
returns table (tag text, uses bigint) language sql stable security invoker set search_path = public as $$
  select h.tag, count(*) as uses
  from public.hashtags h
  join (select hashtag_id from public.video_hashtags vh join public.videos v on v.id = vh.video_id
        union all
        select hashtag_id from public.post_hashtags ph join public.posts p on p.id = ph.post_id) x on x.hashtag_id = h.id
  group by h.tag order by uses desc, h.tag limit least(greatest(_limit, 1), 50)
$$;

create or replace function public.record_video_view(_video_id uuid, _watch_seconds numeric, _completed boolean)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _owner uuid; _is_new boolean;
begin
  if _uid is null then return; end if;
  select user_id into _owner from public.videos where id = _video_id and status = 'published';
  if not found or _owner = _uid then return; end if;
  if not exists (select 1 from public.profiles where id = _uid) then return; end if;
  insert into public.video_views (video_id, viewer_id, view_date, watch_seconds, completed)
  values (_video_id, _uid, current_date, least(greatest(coalesce(_watch_seconds, 0), 0), 3600), coalesce(_completed, false))
  on conflict (video_id, viewer_id, view_date) do update
    set watch_seconds = greatest(public.video_views.watch_seconds, excluded.watch_seconds),
        completed = public.video_views.completed or excluded.completed
  returning (xmax = 0) into _is_new;
  if _is_new then update public.videos set views_count = views_count + 1 where id = _video_id; end if;
end $$;

-- ---------- admin ----------
create or replace function public.admin_dashboard_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles where not is_sample),
    'creators', (select count(*) from public.profiles where is_creator and not is_sample),
    'new_users_7d', (select count(*) from public.profiles where not is_sample and created_at > now() - interval '7 days'),
    'active_viewers_today', (select count(distinct viewer_id) from public.video_views where view_date = current_date),
    'videos', (select count(*) from public.videos where not is_sample),
    'posts', (select count(*) from public.posts where not is_sample),
    'views', (select coalesce(sum(views_count), 0) from public.videos where not is_sample),
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'pending_creators', (select count(*) from public.profiles where creator_status = 'pending'));
end $$;

create or replace function public.admin_set_user_status(_user_id uuid, _status text, _note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  if _status not in ('active','suspended','banned') then raise exception 'Unknown status'; end if;
  if _user_id = auth.uid() then raise exception 'You cannot change your own account status'; end if;
  if public.has_role(_user_id, 'super_admin') then raise exception 'A super admin cannot be suspended or banned'; end if;
  update public.profiles set status = _status, updated_at = now() where id = _user_id;
  insert into public.moderation_actions (actor_id, action, target_type, target_id, note)
  values (auth.uid(), 'user_status:' || _status, 'user', _user_id::text, coalesce(_note, ''));
end $$;

create or replace function public.admin_set_verified(_user_id uuid, _verified boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  update public.profiles set is_verified = _verified, updated_at = now() where id = _user_id;
  insert into public.moderation_actions (actor_id, action, target_type, target_id)
  values (auth.uid(), case when _verified then 'verify' else 'unverify' end, 'user', _user_id::text);
end $$;

create or replace function public.admin_review_creator(_user_id uuid, _approve boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  update public.profiles set creator_status = case when _approve then 'approved' else 'rejected' end,
         is_creator = _approve, updated_at = now() where id = _user_id;
  if _approve then
    insert into public.user_roles (user_id, role) select _user_id, 'creator'
    where exists (select 1 from auth.users where id = _user_id) on conflict do nothing;
  else
    delete from public.user_roles where user_id = _user_id and role = 'creator';
  end if;
  insert into public.moderation_actions (actor_id, action, target_type, target_id)
  values (auth.uid(), case when _approve then 'creator_approved' else 'creator_rejected' end, 'user', _user_id::text);
end $$;

create or replace function public.admin_set_content_status(_target_type text, _target_id uuid, _removed boolean, _note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Not allowed'; end if;
  if _target_type = 'video' then
    update public.videos set status = case when _removed then 'removed' else 'published' end where id = _target_id;
  elsif _target_type = 'post' then
    update public.posts set status = case when _removed then 'removed' else 'published' end where id = _target_id;
  elsif _target_type = 'comment' then
    update public.comments set status = case when _removed then 'removed' else 'visible' end where id = _target_id;
  else raise exception 'Unknown content type';
  end if;
  insert into public.moderation_actions (actor_id, action, target_type, target_id, note)
  values (auth.uid(), case when _removed then 'remove' else 'restore' end, _target_type, _target_id::text, coalesce(_note, ''));
end $$;

create or replace function public.admin_resolve_report(_report_id uuid, _status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Not allowed'; end if;
  if _status not in ('open','resolved','dismissed') then raise exception 'Unknown status'; end if;
  update public.reports set status = _status,
         resolved_by = case when _status = 'open' then null else auth.uid() end,
         resolved_at = case when _status = 'open' then null else now() end
  where id = _report_id;
  insert into public.moderation_actions (actor_id, action, target_type, target_id)
  values (auth.uid(), 'report:' || _status, 'report', _report_id::text);
end $$;

create or replace function public.admin_set_setting(_key text, _value jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  update public.admin_settings set value = _value, updated_by = auth.uid(), updated_at = now() where key = _key;
  if not found then raise exception 'Unknown setting'; end if;
  insert into public.moderation_actions (actor_id, action, target_type, target_id, note)
  values (auth.uid(), 'setting_changed', 'setting', _key, _value::text);
end $$;

create or replace function public.admin_set_role(_user_id uuid, _role public.app_role, _grant boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'Only a super admin can change roles'; end if;
  if _role = 'super_admin' and not _grant and _user_id = auth.uid() then raise exception 'You cannot remove your own super admin role'; end if;
  if _grant then insert into public.user_roles (user_id, role) values (_user_id, _role) on conflict do nothing;
  else delete from public.user_roles where user_id = _user_id and role = _role; end if;
  insert into public.moderation_actions (actor_id, action, target_type, target_id, note)
  values (auth.uid(), case when _grant then 'role_granted' else 'role_removed' end, 'user', _user_id::text, _role::text);
end $$;

revoke execute on function public.complete_onboarding(text, text, text, text[], date, text) from public, anon;
revoke execute on function public.request_creator(text) from public, anon;
revoke execute on function public.feed_for_you(integer, integer) from public, anon;
revoke execute on function public.trending_hashtags(integer) from public, anon;
revoke execute on function public.record_video_view(uuid, numeric, boolean) from public, anon;
revoke execute on function public.admin_dashboard_stats() from public, anon;
revoke execute on function public.admin_set_user_status(uuid, text, text) from public, anon;
revoke execute on function public.admin_set_verified(uuid, boolean) from public, anon;
revoke execute on function public.admin_review_creator(uuid, boolean) from public, anon;
revoke execute on function public.admin_set_content_status(text, uuid, boolean, text) from public, anon;
revoke execute on function public.admin_resolve_report(uuid, text) from public, anon;
revoke execute on function public.admin_set_setting(text, jsonb) from public, anon;
revoke execute on function public.admin_set_role(uuid, public.app_role, boolean) from public, anon;
grant execute on function public.complete_onboarding(text, text, text, text[], date, text) to authenticated;
grant execute on function public.request_creator(text) to authenticated;
grant execute on function public.feed_for_you(integer, integer) to authenticated;
grant execute on function public.trending_hashtags(integer) to authenticated;
grant execute on function public.record_video_view(uuid, numeric, boolean) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_set_user_status(uuid, text, text) to authenticated;
grant execute on function public.admin_set_verified(uuid, boolean) to authenticated;
grant execute on function public.admin_review_creator(uuid, boolean) to authenticated;
grant execute on function public.admin_set_content_status(text, uuid, boolean, text) to authenticated;
grant execute on function public.admin_resolve_report(uuid, text) to authenticated;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;
grant execute on function public.admin_set_role(uuid, public.app_role, boolean) to authenticated;

-- ---------- settings ----------
insert into public.admin_settings (key, value, is_public) values
  ('brand_name', '"Vyra"'::jsonb, true),
  ('sample_content_enabled', 'true'::jsonb, true),
  ('min_age', '13'::jsonb, true);

-- ---------- media storage rules ----------
create policy "media_insert_own_folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media_update_own_folder" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media_delete_own_folder" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);