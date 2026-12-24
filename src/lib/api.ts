import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { DEFAULT_BRAND } from "./brand";
import { signMedia } from "./media";

// All reads and writes go through the browser client, so row-level security decides what each
// member may see or change. Privileged changes are database functions (rpc), never client math.

export type Profile = Tables<"profiles">;
export type Author = Pick<
  Profile,
  "id" | "username" | "display_name" | "avatar_url" | "is_verified" | "is_creator"
>;
export type FeedVideo = Tables<"videos"> & { author: Author; liked: boolean; saved: boolean };
export type PostMedia = Pick<Tables<"post_media">, "id" | "url" | "position">;
export type FeedPost = Tables<"posts"> & {
  author: Author;
  media: PostMedia[];
  liked: boolean;
  saved: boolean;
};
export type CommentRow = Tables<"comments"> & { author: Author };
export type Report = Tables<"reports"> & { reporter: Author | null };
export type Target = { videoId: string } | { postId: string };
export type Me = { id: string; email: string | null; profile: Profile | null; roles: string[] };
export type FeedTab = "foryou" | "following" | "trending";

const AUTHOR = "id, username, display_name, avatar_url, is_verified, is_creator";
const VIDEO_SELECT = `*, author:profiles!videos_user_id_fkey(${AUTHOR})`;
const POST_SELECT = `*, author:profiles!posts_user_id_fkey(${AUTHOR}), media:post_media(id, url, position)`;
const COMMENT_SELECT = `*, author:profiles!comments_user_id_fkey(${AUTHOR})`;

export const FEED_PAGE = 6;
export const LIST_PAGE = 12;

function unwrap<T>(result: { data: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

function check(result: { error: { message: string } | null }): void {
  if (result.error) throw new Error(result.error.message);
}

export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

async function requireUserId(): Promise<string> {
  const id = await currentUserId();
  if (!id) throw new Error("Please sign in again.");
  return id;
}

function targetColumn(target: Target): { column: "video_id" | "post_id"; id: string } {
  return "videoId" in target
    ? { column: "video_id", id: target.videoId }
    : { column: "post_id", id: target.postId };
}

async function decorate<T extends { id: string }>(
  rows: T[],
  column: "video_id" | "post_id",
): Promise<(T & { liked: boolean; saved: boolean })[]> {
  const userId = await currentUserId();
  const ids = rows.map((row) => row.id);
  let liked = new Set<string | null>();
  let saved = new Set<string | null>();
  if (userId && ids.length > 0) {
    const [likes, bookmarks] = await Promise.all([
      supabase.from("likes").select("video_id, post_id").eq("user_id", userId).in(column, ids),
      supabase.from("bookmarks").select("video_id, post_id").eq("user_id", userId).in(column, ids),
    ]);
    liked = new Set((likes.data ?? []).map((row) => row[column]));
    saved = new Set((bookmarks.data ?? []).map((row) => row[column]));
  }
  const sorted = rows.map((row) => {
    const media = (row as { media?: PostMedia[] }).media;
    return media ? { ...row, media: [...media].sort((a, b) => a.position - b.position) } : row;
  });
  return signMedia(
    sorted.map((row) => ({ ...row, liked: liked.has(row.id), saved: saved.has(row.id) })),
  );
}

// ---------- me ----------
export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async (): Promise<Me> => {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) throw new Error("Not signed in");
    const [profile, roles] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    return {
      id: user.id,
      email: user.email ?? null,
      profile: await signMedia(unwrap<Profile | null>(profile)),
      roles: (roles.data ?? []).map((row) => row.role),
    };
  },
  staleTime: 30_000,
});

export function isStaff(me: Me): boolean {
  return me.roles.some((role) => role === "moderator" || role === "admin" || role === "super_admin");
}
export function isAdmin(me: Me): boolean {
  return me.roles.some((role) => role === "admin" || role === "super_admin");
}

// ---------- settings ----------
export type PublicSettings = { brandName: string; sampleContent: boolean; minAge: number };

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async (): Promise<PublicSettings> => {
    const rows = unwrap<{ key: string; value: unknown }[]>(
      await supabase.from("admin_settings").select("key, value").eq("is_public", true),
    );
    const byKey = new Map(rows.map((row) => [row.key, row.value]));
    const brand = byKey.get("brand_name");
    const minAge = byKey.get("min_age");
    return {
      brandName: typeof brand === "string" && brand.trim() ? brand : DEFAULT_BRAND,
      sampleContent: byKey.get("sample_content_enabled") === true,
      minAge: typeof minAge === "number" ? minAge : 13,
    };
  },
  staleTime: 60_000,
});

// ---------- video feeds ----------
export async function fetchFeed(tab: FeedTab, page: number): Promise<FeedVideo[]> {
  const from = page * FEED_PAGE;
  if (tab === "foryou") {
    const rows = unwrap<Tables<"videos">[]>(
      await supabase.rpc("feed_for_you", { _limit: FEED_PAGE, _offset: from }).select(VIDEO_SELECT),
    );
    return decorate(rows as FeedVideo[], "video_id");
  }
  let query = supabase.from("videos").select(VIDEO_SELECT).eq("status", "published");
  if (tab === "following") {
    const ids = await fetchFollowingIds();
    if (ids.length === 0) return [];
    query = query.in("user_id", ids).order("created_at", { ascending: false }).order("id");
  } else {
    query = query
      .order("views_count", { ascending: false })
      .order("likes_count", { ascending: false })
      .order("id");
  }
  const rows = unwrap<FeedVideo[]>(await query.range(from, from + FEED_PAGE - 1));
  return decorate(rows, "video_id");
}

export const videoQuery = (id: string) =>
  queryOptions({
    queryKey: ["video", id],
    queryFn: async (): Promise<FeedVideo | null> => {
      const row = unwrap<FeedVideo | null>(
        await supabase.from("videos").select(VIDEO_SELECT).eq("id", id).maybeSingle(),
      );
      if (!row) return null;
      const [video] = await decorate([row], "video_id");
      return video ?? null;
    },
  });

export const trendingVideosQuery = queryOptions({
  queryKey: ["videos", "trending-grid"],
  queryFn: async () => {
    const rows = unwrap<FeedVideo[]>(
      await supabase
        .from("videos")
        .select(VIDEO_SELECT)
        .eq("status", "published")
        .order("views_count", { ascending: false })
        .order("likes_count", { ascending: false })
        .order("id")
        .limit(9),
    );
    return decorate(rows, "video_id");
  },
});

export const userVideosQuery = (userId: string) =>
  queryOptions({
    queryKey: ["videos", "by-user", userId],
    queryFn: async () => {
      const rows = unwrap<FeedVideo[]>(
        await supabase
          .from("videos")
          .select(VIDEO_SELECT)
          .eq("user_id", userId)
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(60),
      );
      return decorate(rows, "video_id");
    },
  });

// ---------- posts ----------
export async function fetchPosts(page: number, sort: "new" | "popular" = "new"): Promise<FeedPost[]> {
  const from = page * LIST_PAGE;
  let query = supabase.from("posts").select(POST_SELECT).eq("status", "published");
  query =
    sort === "popular"
      ? query.order("likes_count", { ascending: false }).order("id")
      : query.order("created_at", { ascending: false }).order("id");
  const rows = unwrap<FeedPost[]>(await query.range(from, from + LIST_PAGE - 1));
  return decorate(rows, "post_id");
}

export const popularPostsQuery = queryOptions({
  queryKey: ["posts", "popular-preview"],
  queryFn: async () => (await fetchPosts(0, "popular")).slice(0, 3),
});

export const userPostsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["posts", "by-user", userId],
    queryFn: async () => {
      const rows = unwrap<FeedPost[]>(
        await supabase
          .from("posts")
          .select(POST_SELECT)
          .eq("user_id", userId)
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(40),
      );
      return decorate(rows, "post_id");
    },
  });

export const savedQuery = queryOptions({
  queryKey: ["saved"],
  queryFn: async (): Promise<{ videos: FeedVideo[]; posts: FeedPost[] }> => {
    const userId = await requireUserId();
    const rows = unwrap<{ video_id: string | null; post_id: string | null }[]>(
      await supabase
        .from("bookmarks")
        .select("video_id, post_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(60),
    );
    const videoIds = rows.flatMap((row) => (row.video_id ? [row.video_id] : []));
    const postIds = rows.flatMap((row) => (row.post_id ? [row.post_id] : []));
    const [videos, posts] = await Promise.all([
      videoIds.length
        ? supabase.from("videos").select(VIDEO_SELECT).in("id", videoIds).eq("status", "published")
        : null,
      postIds.length
        ? supabase.from("posts").select(POST_SELECT).in("id", postIds).eq("status", "published")
        : null,
    ]);
    return {
      videos: await decorate(videos ? unwrap<FeedVideo[]>(videos) : [], "video_id"),
      posts: await decorate(posts ? unwrap<FeedPost[]>(posts) : [], "post_id"),
    };
  },
});

// ---------- hashtags ----------
export const trendingHashtagsQuery = queryOptions({
  queryKey: ["hashtags", "trending"],
  queryFn: async () =>
    unwrap<{ tag: string; uses: number }[]>(await supabase.rpc("trending_hashtags", { _limit: 12 })),
});

export const hashtagQuery = (tag: string) =>
  queryOptions({
    queryKey: ["hashtag", tag],
    queryFn: async (): Promise<{ videos: FeedVideo[]; posts: FeedPost[] }> => {
      const hashtag = unwrap<{ id: string } | null>(
        await supabase.from("hashtags").select("id").eq("tag", tag.toLowerCase()).maybeSingle(),
      );
      if (!hashtag) return { videos: [], posts: [] };
      const [videoLinks, postLinks] = await Promise.all([
        supabase.from("video_hashtags").select("video_id").eq("hashtag_id", hashtag.id).limit(60),
        supabase.from("post_hashtags").select("post_id").eq("hashtag_id", hashtag.id).limit(40),
      ]);
      const videoIds = (videoLinks.data ?? []).map((row) => row.video_id);
      const postIds = (postLinks.data ?? []).map((row) => row.post_id);
      const [videos, posts] = await Promise.all([
        videoIds.length
          ? supabase
              .from("videos")
              .select(VIDEO_SELECT)
              .in("id", videoIds)
              .eq("status", "published")
              .order("created_at", { ascending: false })
          : null,
        postIds.length
          ? supabase
              .from("posts")
              .select(POST_SELECT)
              .in("id", postIds)
              .eq("status", "published")
              .order("created_at", { ascending: false })
          : null,
      ]);
      return {
        videos: await decorate(videos ? unwrap<FeedVideo[]>(videos) : [], "video_id"),
        posts: await decorate(posts ? unwrap<FeedPost[]>(posts) : [], "post_id"),
      };
    },
  });

// ---------- profiles and follows ----------
export const profileQuery = (username: string) =>
  queryOptions({
    queryKey: ["profile", username.toLowerCase()],
    queryFn: async (): Promise<{ profile: Profile; totalViews: number } | null> => {
      const profile = unwrap<Profile | null>(
        await supabase.from("profiles").select("*").eq("username", username.toLowerCase()).maybeSingle(),
      );
      if (!profile) return null;
      const views = await supabase.rpc("profile_total_views", { _user_id: profile.id });
      return { profile: await signMedia(profile), totalViews: Number(views.data ?? 0) };
    },
  });

export const creatorsQuery = (sort: "popular" | "new") =>
  queryOptions({
    queryKey: ["creators", sort],
    queryFn: async () => {
      const query = supabase.from("profiles").select("*").eq("onboarded", true).eq("status", "active");
      const rows = unwrap<Profile[]>(
        await (sort === "popular"
          ? query.eq("is_creator", true).order("followers_count", { ascending: false }).order("id")
          : query.order("created_at", { ascending: false })
        ).limit(8),
      );
      return signMedia(rows);
    },
  });

async function fetchFollowingIds(): Promise<string[]> {
  const userId = await currentUserId();
  if (!userId) return [];
  const rows = unwrap<{ following_id: string }[]>(
    await supabase.from("follows").select("following_id").eq("follower_id", userId).limit(1000),
  );
  return rows.map((row) => row.following_id);
}

export const followingQuery = queryOptions({
  queryKey: ["following"],
  queryFn: fetchFollowingIds,
  staleTime: 30_000,
});

export async function setFollow(profileId: string, follow: boolean): Promise<void> {
  const userId = await requireUserId();
  check(
    follow
      ? await supabase.from("follows").insert({ follower_id: userId, following_id: profileId })
      : await supabase.from("follows").delete().eq("follower_id", userId).eq("following_id", profileId),
  );
}

export const CONNECTIONS_LIMIT = 100;

/** The newest followers of a member, or the newest members they follow. */
export const connectionsQuery = (profileId: string, kind: "followers" | "following") =>
  queryOptions({
    queryKey: ["profile", "connections", profileId, kind],
    queryFn: async (): Promise<Author[]> => {
      const rows = unwrap<{ person: Author | null }[]>(
        await supabase
          .from("follows")
          .select(
            kind === "followers"
              ? `person:profiles!follows_follower_id_fkey(${AUTHOR})`
              : `person:profiles!follows_following_id_fkey(${AUTHOR})`,
          )
          .eq(kind === "followers" ? "following_id" : "follower_id", profileId)
          .order("created_at", { ascending: false })
          .limit(CONNECTIONS_LIMIT),
      );
      return signMedia(rows.flatMap((row) => (row.person ? [row.person] : [])));
    },
  });

// ---------- search ----------
export const searchQuery = (term: string) =>
  queryOptions({
    queryKey: ["search", term],
    queryFn: async (): Promise<{ people: Profile[]; videos: FeedVideo[]; tags: string[] }> => {
      const clean = term.replace(/[%_,()\\#@"']/g, " ").trim();
      if (!clean) return { people: [], videos: [], tags: [] };
      const [people, videos, tags] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("onboarded", true)
          .or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%`)
          .order("followers_count", { ascending: false })
          .limit(8),
        supabase
          .from("videos")
          .select(VIDEO_SELECT)
          .eq("status", "published")
          .ilike("caption", `%${clean}%`)
          .order("views_count", { ascending: false })
          .limit(12),
        supabase.from("hashtags").select("tag").ilike("tag", `%${clean.replace(/\s+/g, "")}%`).limit(8),
      ]);
      return {
        people: await signMedia(unwrap<Profile[]>(people)),
        videos: await decorate(unwrap<FeedVideo[]>(videos), "video_id"),
        tags: unwrap<{ tag: string }[]>(tags).map((row) => row.tag),
      };
    },
  });

// ---------- likes, saves, comments ----------
export async function setLike(target: Target, on: boolean): Promise<void> {
  const userId = await requireUserId();
  const { column, id } = targetColumn(target);
  check(
    on
      ? await supabase
          .from("likes")
          .insert(column === "video_id" ? { user_id: userId, video_id: id } : { user_id: userId, post_id: id })
      : await supabase.from("likes").delete().eq("user_id", userId).eq(column, id),
  );
}

export async function setSaved(target: Target, on: boolean): Promise<void> {
  const userId = await requireUserId();
  const { column, id } = targetColumn(target);
  check(
    on
      ? await supabase
          .from("bookmarks")
          .insert(column === "video_id" ? { user_id: userId, video_id: id } : { user_id: userId, post_id: id })
      : await supabase.from("bookmarks").delete().eq("user_id", userId).eq(column, id),
  );
}

export const commentsQuery = (target: Target) => {
  const { column, id } = targetColumn(target);
  return queryOptions({
    queryKey: ["comments", column, id],
    queryFn: async () =>
      signMedia(
        unwrap<CommentRow[]>(
          await supabase
            .from("comments")
            .select(COMMENT_SELECT)
            .eq(column, id)
            .eq("status", "visible")
            .order("created_at", { ascending: true })
            .limit(300),
        ),
      ),
  });
};

export async function addComment(target: Target, body: string, parentId: string | null): Promise<void> {
  const userId = await requireUserId();
  const { column, id } = targetColumn(target);
  const base = { user_id: userId, body: body.trim(), parent_id: parentId };
  check(
    await supabase
      .from("comments")
      .insert(column === "video_id" ? { ...base, video_id: id } : { ...base, post_id: id }),
  );
}

export async function deleteComment(id: string): Promise<void> {
  check(await supabase.from("comments").delete().eq("id", id));
}

export async function reportContent(
  targetType: "video" | "post" | "comment" | "user" | "call",
  targetId: string,
  reason: string,
  details: string,
): Promise<void> {
  const userId = await requireUserId();
  check(
    await supabase.from("reports").insert({
      reporter_id: userId,
      target_type: targetType,
      target_id: targetId,
      reason,
      details: details.trim().slice(0, 1000),
    }),
  );
}

export async function recordView(videoId: string, seconds: number, completed: boolean): Promise<void> {
  await supabase.rpc("record_video_view", {
    _video_id: videoId,
    _watch_seconds: Math.round(seconds * 10) / 10,
    _completed: completed,
  });
}

// ---------- creating and removing content ----------
export async function createVideo(input: {
  videoUrl: string;
  thumbnailUrl: string | null;
  caption: string;
  musicTitle: string;
  duration: number | null;
}): Promise<string> {
  const userId = await requireUserId();
  const row = unwrap<{ id: string }>(
    await supabase
      .from("videos")
      .insert({
        user_id: userId,
        video_url: input.videoUrl,
        thumbnail_url: input.thumbnailUrl,
        caption: input.caption.trim(),
        music_title: input.musicTitle.trim() || null,
        duration_seconds: input.duration,
      })
      .select("id")
      .single(),
  );
  return row.id;
}

export async function createPost(kind: "text" | "photo", body: string, imageUrls: string[]): Promise<void> {
  const userId = await requireUserId();
  const post = unwrap<{ id: string }>(
    await supabase.from("posts").insert({ user_id: userId, kind, body: body.trim() }).select("id").single(),
  );
  if (imageUrls.length > 0) {
    const media = await supabase
      .from("post_media")
      .insert(imageUrls.map((url, position) => ({ post_id: post.id, url, position })));
    if (media.error) {
      await supabase.from("posts").delete().eq("id", post.id);
      throw new Error(media.error.message);
    }
  }
}

export async function deleteVideo(id: string): Promise<void> {
  check(await supabase.from("videos").delete().eq("id", id));
}
export async function deletePost(id: string): Promise<void> {
  check(await supabase.from("posts").delete().eq("id", id));
}

// ---------- profile ----------
export async function completeOnboarding(input: {
  username: string;
  displayName: string;
  bio: string;
  interests: string[];
  dateOfBirth: string;
  avatarUrl: string | null;
}): Promise<void> {
  check(
    await supabase.rpc("complete_onboarding", {
      _username: input.username,
      _display_name: input.displayName,
      _bio: input.bio,
      _interests: input.interests,
      _date_of_birth: input.dateOfBirth,
      ...(input.avatarUrl ? { _avatar_url: input.avatarUrl } : {}),
    }),
  );
}

export async function updateProfile(input: {
  display_name: string;
  bio: string;
  interests: string[];
  avatar_url?: string;
  cover_url?: string;
}): Promise<void> {
  const userId = await requireUserId();
  check(await supabase.from("profiles").update(input).eq("id", userId));
}

export async function requestCreator(category: string): Promise<void> {
  check(await supabase.rpc("request_creator", { _category: category }));
}

// ---------- admin ----------
export type AdminStats = {
  users: number;
  creators: number;
  new_users_7d: number;
  active_viewers_today: number;
  videos: number;
  posts: number;
  views: number;
  open_reports: number;
  pending_creators: number;
};

export const adminStatsQuery = queryOptions({
  queryKey: ["admin", "stats"],
  queryFn: async () => unwrap<AdminStats>(await supabase.rpc("admin_dashboard_stats")),
});

export const adminUsersQuery = (term: string, page: number) =>
  queryOptions({
    queryKey: ["admin", "users", term, page],
    queryFn: async () => {
      const clean = term.replace(/[%_,()\\#@"']/g, " ").trim();
      let query = supabase.from("profiles").select("*").eq("is_sample", false);
      if (clean) query = query.or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%`);
      const rows = unwrap<Profile[]>(
        await query
          .order("created_at", { ascending: false })
          .order("id")
          .range(page * 20, page * 20 + 19),
      );
      return signMedia(rows);
    },
  });

export const adminContentQuery = queryOptions({
  queryKey: ["admin", "content"],
  queryFn: async () => {
    const [videos, posts] = await Promise.all([
      supabase.from("videos").select(VIDEO_SELECT).order("created_at", { ascending: false }).limit(30),
      supabase.from("posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(30),
    ]);
    return signMedia({ videos: unwrap<FeedVideo[]>(videos), posts: unwrap<FeedPost[]>(posts) });
  },
});

export const adminReportsQuery = queryOptions({
  queryKey: ["admin", "reports"],
  queryFn: async () =>
    signMedia(
      unwrap<Report[]>(
        await supabase
          .from("reports")
          .select(`*, reporter:profiles!reports_reporter_id_fkey(${AUTHOR})`)
          .order("status", { ascending: true })
          .order("created_at", { ascending: false })
          .limit(100),
      ),
    ),
});

export const adminActions = {
  setUserStatus: async (userId: string, status: "active" | "suspended" | "banned") =>
    check(await supabase.rpc("admin_set_user_status", { _user_id: userId, _status: status })),
  setVerified: async (userId: string, verified: boolean) =>
    check(await supabase.rpc("admin_set_verified", { _user_id: userId, _verified: verified })),
  reviewCreator: async (userId: string, approve: boolean) =>
    check(await supabase.rpc("admin_review_creator", { _user_id: userId, _approve: approve })),
  setContentRemoved: async (type: "video" | "post" | "comment", id: string, removed: boolean) =>
    check(
      await supabase.rpc("admin_set_content_status", {
        _target_type: type,
        _target_id: id,
        _removed: removed,
      }),
    ),
  resolveReport: async (id: string, status: "resolved" | "dismissed" | "open") =>
    check(await supabase.rpc("admin_resolve_report", { _report_id: id, _status: status })),
  setSetting: async (key: string, value: string | number | boolean) =>
    check(await supabase.rpc("admin_set_setting", { _key: key, _value: value })),
};


// ---------- Phase 2 creator economy ----------
// Wallet, gifts, memberships, earnings and withdrawals. Reads use the browser client (RLS decides
// access); every balance change is a database function that writes the permanent ledger.

export type Wallet = Tables<"wallets">;
export type CoinPackage = Tables<"coin_packages">;
export type MembershipPlan = Tables<"membership_plans">;
export type Gift = Tables<"gifts">;
export type WalletTransaction = Tables<"wallet_transactions">;
export type Payment = Tables<"payment_transactions">;
export type Membership = Tables<"creator_memberships">;
export type Withdrawal = Tables<"creator_withdrawals">;
export type GiftTransaction = Tables<"gift_transactions">;
type PersonLite = { id: string; username: string | null; display_name: string; avatar_url: string | null };
export type GiftWithPeople = GiftTransaction & { sender: PersonLite | null; creator: PersonLite | null };

const PERSON = "id, username, display_name, avatar_url";

export type EconomySettings = {
  giftSharePct: number;
  coinValuePaise: number;
  minWithdrawalCoins: number;
  videoCoinsPer1000: number;
  monthlyUploadLimit: number;
};

export const economySettingsQuery = queryOptions({
  queryKey: ["settings", "economy"],
  queryFn: async (): Promise<EconomySettings> => {
    const rows = unwrap<{ key: string; value: unknown }[]>(
      await supabase
        .from("admin_settings")
        .select("key, value")
        .in("key", [
          "gift_creator_share_pct",
          "earning_coin_value_paise",
          "min_withdrawal_coins",
          "video_coins_per_1000_views",
          "monthly_upload_limit",
        ]),
    );
    const num = (key: string, fallback: number) => {
      const value = rows.find((row) => row.key === key)?.value;
      return typeof value === "number" ? value : fallback;
    };
    return {
      giftSharePct: num("gift_creator_share_pct", 0),
      coinValuePaise: num("earning_coin_value_paise", 0),
      minWithdrawalCoins: num("min_withdrawal_coins", 1000),
      videoCoinsPer1000: num("video_coins_per_1000_views", 0),
      monthlyUploadLimit: num("monthly_upload_limit", 0),
    };
  },
  staleTime: 60_000,
});

// ---------- wallet ----------
export const walletQuery = queryOptions({
  queryKey: ["wallet"],
  queryFn: async (): Promise<Wallet> => {
    const id = await requireUserId();
    const row = unwrap<Wallet | null>(await supabase.from("wallets").select("*").eq("user_id", id).maybeSingle());
    return (
      row ?? {
        user_id: id,
        coins: 0,
        bonus_coins: 0,
        earnings_pending: 0,
        earnings_available: 0,
        earnings_locked: 0,
        updated_at: new Date().toISOString(),
      }
    );
  },
});

export const walletHistoryQuery = (scope: "spending" | "earnings") =>
  queryOptions({
    queryKey: ["wallet", "history", scope],
    queryFn: async () => {
      const id = await requireUserId();
      const buckets =
        scope === "spending" ? ["coins", "bonus_coins"] : ["earnings_pending", "earnings_available", "earnings_locked"];
      return unwrap<WalletTransaction[]>(
        await supabase
          .from("wallet_transactions")
          .select("*")
          .eq("user_id", id)
          .in("bucket", buckets)
          .order("created_at", { ascending: false })
          .order("id")
          .limit(100),
      );
    },
  });

export const myPaymentsQuery = queryOptions({
  queryKey: ["wallet", "payments"],
  queryFn: async () => {
    const id = await requireUserId();
    return unwrap<Payment[]>(
      await supabase
        .from("payment_transactions")
        .select("*")
        .eq("user_id", id)
        .order("created_at", { ascending: false })
        .limit(100),
    );
  },
});

export const myGiftsQuery = queryOptions({
  queryKey: ["wallet", "gifts"],
  queryFn: async () => {
    const id = await requireUserId();
    const rows = unwrap<GiftWithPeople[]>(
      await supabase
        .from("gift_transactions")
        .select(
          `*, sender:profiles!gift_transactions_sender_id_fkey(${PERSON}), creator:profiles!gift_transactions_creator_id_fkey(${PERSON})`,
        )
        .or(`sender_id.eq.${id},creator_id.eq.${id}`)
        .order("created_at", { ascending: false })
        .limit(100),
    );
    return signMedia(rows);
  },
});

// ---------- catalog ----------
export const coinPackagesQuery = queryOptions({
  queryKey: ["catalog", "coin-packages"],
  queryFn: async () =>
    unwrap<CoinPackage[]>(
      await supabase.from("coin_packages").select("*").eq("is_active", true).order("sort_order").order("id"),
    ),
});

export const membershipPlansQuery = queryOptions({
  queryKey: ["catalog", "membership-plans"],
  queryFn: async () => {
    const rows = unwrap<MembershipPlan[]>(
      await supabase.from("membership_plans").select("*").eq("is_active", true).order("price_paise"),
    );
    return rows;
  },
});

export const giftsQuery = queryOptions({
  queryKey: ["catalog", "gifts"],
  queryFn: async () =>
    unwrap<Gift[]>(await supabase.from("gifts").select("*").eq("is_active", true).order("sort_order").order("id")),
  staleTime: 5 * 60_000,
});

export const myMembershipsQuery = queryOptions({
  queryKey: ["wallet", "memberships"],
  queryFn: async () => {
    const id = await requireUserId();
    return unwrap<(Membership & { plan: { name: string } | null })[]>(
      await supabase
        .from("creator_memberships")
        .select("*, plan:membership_plans(name)")
        .eq("user_id", id)
        .order("ends_at", { ascending: false })
        .limit(20),
    );
  },
});

// ---------- gifts ----------
export async function sendGift(input: {
  giftId: string;
  creatorId: string;
  videoId: string | null;
  key: string;
}): Promise<{ coins: number; bonus_coins: number }> {
  return unwrap(
    await supabase.rpc("send_gift", {
      _gift_id: input.giftId,
      _creator_id: input.creatorId,
      // The database function accepts a missing video; the generated type marks it required.
      _video_id: input.videoId as string,
      _key: input.key,
    }),
  );
}

// ---------- creator studio ----------
export type StudioStats = {
  days: number;
  total_views: number;
  likes: number;
  comments: number;
  videos: number;
  followers: number;
  followers_gained: number;
  profile_visits: number;
  earnings_total: number;
  earnings_today: number;
  earnings_month: number;
  earnings_approved: number;
  by_source: Record<string, number>;
  daily: { day: string; views: number; earnings: number }[];
};

export const studioStatsQuery = (days: number) =>
  queryOptions({
    queryKey: ["studio", "stats", days],
    queryFn: async () => unwrap<StudioStats>(await supabase.rpc("creator_studio_stats", { _days: days })),
  });

export type VideoReportRow = {
  video_id: string;
  caption: string;
  thumbnail_url: string | null;
  views_count: number;
  likes_count: number;
  comments_count: number;
  created_at: string;
  earned: number;
  pending: number;
  gifts: number;
};

export const videoReportQuery = queryOptions({
  queryKey: ["studio", "videos"],
  queryFn: async () => signMedia(unwrap<VideoReportRow[]>(await supabase.rpc("creator_video_report"))),
});

export const myWithdrawalsQuery = queryOptions({
  queryKey: ["studio", "withdrawals"],
  queryFn: async () => {
    const id = await requireUserId();
    return unwrap<Withdrawal[]>(
      await supabase
        .from("creator_withdrawals")
        .select("*")
        .eq("creator_id", id)
        .order("created_at", { ascending: false })
        .limit(50),
    );
  },
});

export async function applyForMonetization(): Promise<void> {
  check(await supabase.rpc("apply_for_monetization"));
}

export async function requestWithdrawal(coins: number, method: "upi" | "bank", details: string): Promise<void> {
  check(await supabase.rpc("request_withdrawal", { _coins: coins, _method: method, _details: details }));
}

export async function recordProfileVisit(profileId: string): Promise<void> {
  await supabase.rpc("record_profile_visit", { _profile_id: profileId });
}

// ---------- admin ----------
export type FinanceStats = {
  revenue_paise: number;
  recharge_revenue_paise: number;
  membership_revenue_paise: number;
  refunded_paise: number;
  failed_payments: number;
  active_members: number;
  pending_withdrawals: number;
  pending_withdrawals_paise: number;
  paid_out_paise: number;
  pending_earnings: number;
  gift_coins_spent: number;
  gifts_sent: number;
  monetization_applications: number;
};

export const adminFinanceQuery = queryOptions({
  queryKey: ["admin", "finance"],
  queryFn: async () => unwrap<FinanceStats>(await supabase.rpc("admin_finance_stats")),
});

export const adminPendingEarningsQuery = queryOptions({
  queryKey: ["admin", "earnings"],
  queryFn: async () =>
    signMedia(
      unwrap<
        {
          creator_id: string;
          username: string | null;
          display_name: string;
          avatar_url: string | null;
          pending: number;
          items: number;
          video: number;
          gift: number;
          oldest: string;
        }[]
      >(await supabase.rpc("admin_pending_earnings")),
    ),
});

export const adminMonetizationQuery = queryOptions({
  queryKey: ["admin", "monetization"],
  queryFn: async () =>
    signMedia(
      unwrap<Tables<"profiles">[]>(
        await supabase
          .from("profiles")
          .select("*")
          .eq("monetization_status", "pending")
          .order("updated_at")
          .limit(100),
      ),
    ),
});

export type WithdrawalWithCreator = Withdrawal & { creator: PersonLite | null };
export const adminWithdrawalsQuery = queryOptions({
  queryKey: ["admin", "withdrawals"],
  queryFn: async () =>
    signMedia(
      unwrap<WithdrawalWithCreator[]>(
        await supabase
          .from("creator_withdrawals")
          .select(`*, creator:profiles!creator_withdrawals_creator_id_fkey(${PERSON})`)
          .order("created_at", { ascending: false })
          .limit(100),
      ),
    ),
});

export type PaymentWithUser = Payment & { user: PersonLite | null };
export const adminPaymentsQuery = queryOptions({
  queryKey: ["admin", "payments"],
  queryFn: async () =>
    signMedia(
      unwrap<PaymentWithUser[]>(
        await supabase
          .from("payment_transactions")
          .select(`*, user:profiles!payment_transactions_user_id_fkey(${PERSON})`)
          .order("created_at", { ascending: false })
          .limit(100),
      ),
    ),
});

export const adminCatalogQuery = queryOptions({
  queryKey: ["admin", "catalog"],
  queryFn: async () => {
    const [packages, plans, gifts] = await Promise.all([
      supabase.from("coin_packages").select("*").order("sort_order").order("id"),
      supabase.from("membership_plans").select("*").order("price_paise"),
      supabase.from("gifts").select("*").order("sort_order").order("id"),
    ]);
    return {
      packages: unwrap<CoinPackage[]>(packages),
      plans: unwrap<MembershipPlan[]>(plans),
      gifts: unwrap<Gift[]>(gifts),
    };
  },
});

export async function findMemberByUsername(username: string): Promise<PersonLite> {
  const clean = username.trim().replace(/^@/, "").toLowerCase();
  const row = unwrap<PersonLite | null>(
    await supabase.from("profiles").select(PERSON).eq("username", clean).eq("is_sample", false).maybeSingle(),
  );
  if (!row) throw new Error(`No member called @${clean}`);
  return row;
}

export const economyAdmin = {
  reviewMonetization: async (userId: string, approve: boolean) =>
    check(await supabase.rpc("admin_review_monetization", { _user_id: userId, _approve: approve })),
  reviewEarnings: async (creatorId: string, approve: boolean, note: string) =>
    check(await supabase.rpc("admin_review_earnings", { _creator_id: creatorId, _approve: approve, _note: note })),
  calculateVideoEarnings: async (days: number) =>
    unwrap<number>(await supabase.rpc("admin_calculate_video_earnings", { _days: days })),
  processWithdrawal: async (id: string, action: "approve" | "paid" | "reject", note: string, reference: string) =>
    check(
      await supabase.rpc("admin_process_withdrawal", {
        _id: id,
        _action: action,
        _note: note,
        _reference: reference,
      }),
    ),
  adjustCoins: async (userId: string, amount: number, note: string) =>
    check(await supabase.rpc("admin_adjust_coins", { _user_id: userId, _amount: amount, _note: note })),
  grantMembership: async (userId: string, planId: string, note: string) =>
    check(await supabase.rpc("admin_grant_membership", { _user_id: userId, _plan_id: planId, _note: note })),
  savePackage: async (row: Partial<CoinPackage> & Pick<CoinPackage, "name" | "coins" | "bonus_coins" | "price_paise">) => {
    const values = {
      name: row.name,
      coins: row.coins,
      bonus_coins: row.bonus_coins,
      price_paise: row.price_paise,
      is_active: row.is_active ?? true,
      sort_order: row.sort_order ?? 0,
    };
    check(
      row.id
        ? await supabase.from("coin_packages").update(values).eq("id", row.id)
        : await supabase.from("coin_packages").insert(values),
    );
  },
  savePlan: async (id: string, values: Partial<Omit<MembershipPlan, "id" | "tier" | "created_at">>) =>
    check(await supabase.from("membership_plans").update(values).eq("id", id)),
  saveGift: async (row: Partial<Gift> & Pick<Gift, "name" | "emoji" | "coin_price" | "category">) => {
    const values = {
      name: row.name,
      emoji: row.emoji,
      coin_price: row.coin_price,
      category: row.category,
      is_animated: row.is_animated ?? false,
      is_active: row.is_active ?? true,
      sort_order: row.sort_order ?? 0,
    };
    check(
      row.id ? await supabase.from("gifts").update(values).eq("id", row.id) : await supabase.from("gifts").insert(values),
    );
  },
};

export function isActiveMember(profile: { membership_until: string | null }): boolean {
  return !!profile.membership_until && new Date(profile.membership_until).getTime() > Date.now();
}

export const TIER_LABEL: Record<string, string> = { starter: "Starter", pro: "Pro", elite: "Elite" };


// ---------- Phase 3 calling (member access stays subject to RLS) ----------
export type CallKind = "audio" | "video";
export type Person = { id: string; username: string | null; display_name: string; avatar_url: string | null };
export type CallSettings = {
  user_id: string;
  audio_enabled: boolean;
  video_enabled: boolean;
  availability: "available" | "busy" | "offline";
  min_balance_coins: number;
};
export type CallSession = {
  id: string;
  caller_id: string;
  creator_id: string;
  kind: CallKind;
  status: string;
  rate_per_minute: number;
  connected_at: string | null;
  ended_at: string | null;
  end_reason: string | null;
  billed_minutes: number;
  coins_charged: number;
  creator_earned: number;
  refunded: boolean;
  created_at: string;
  caller: Person | null;
  creator: Person | null;
};
export type CallingPackage = { id: string; name: string; coins: number; price_paise: number; is_active: boolean; sort_order: number };
export type CallRates = { audio: number; video: number; creatorSharePct: number; graceSeconds: number; minAge: number };

const CALL_SELECT = `id, caller_id, creator_id, kind, status, rate_per_minute, connected_at, ended_at, end_reason, billed_minutes, coins_charged, creator_earned, refunded, created_at, caller:profiles!call_sessions_caller_id_fkey(${PERSON}), creator:profiles!call_sessions_creator_id_fkey(${PERSON})`;

async function signPeople(rows: CallSession[]): Promise<CallSession[]> {
  return signMedia(rows);
}

export const callRatesQuery = queryOptions({
  queryKey: ["settings", "calling"],
  queryFn: async (): Promise<CallRates> => {
    const rows = unwrap<{ key: string; value: unknown }[]>(
      await supabase
        .from("admin_settings")
        .select("key, value")
        .in("key", ["call_audio_coins_per_minute", "call_video_coins_per_minute", "call_creator_share_pct", "call_grace_seconds", "call_min_age"]),
    );
    const num = (key: string, fallback: number) => {
      const value = rows.find((row) => row.key === key)?.value;
      return typeof value === "number" ? value : fallback;
    };
    return {
      audio: num("call_audio_coins_per_minute", 0),
      video: num("call_video_coins_per_minute", 0),
      creatorSharePct: num("call_creator_share_pct", 0),
      graceSeconds: num("call_grace_seconds", 0),
      minAge: num("call_min_age", 18),
    };
  },
  staleTime: 60_000,
});

export const callSettingsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["calls", "settings", userId],
    queryFn: async () =>
      unwrap<CallSettings | null>(
        await supabase
          .from("creator_call_settings")
          .select("user_id, audio_enabled, video_enabled, availability, min_balance_coins")
          .eq("user_id", userId)
          .maybeSingle(),
      ),
    staleTime: 15_000,
  });

export async function saveCallSettings(input: Omit<CallSettings, "user_id">): Promise<void> {
  unwrap(
    await supabase.rpc("set_call_settings", {
      _audio: input.audio_enabled,
      _video: input.video_enabled,
      _availability: input.availability,
      _min_balance: input.min_balance_coins,
    }),
  );
}

export async function startCall(creatorId: string, kind: CallKind): Promise<string> {
  return unwrap<string>(await supabase.rpc("start_call", { _creator_id: creatorId, _kind: kind }));
}

export async function respondToCall(callId: string, accept: boolean): Promise<string> {
  return unwrap<string>(await supabase.rpc("respond_call", { _id: callId, _accept: accept }));
}

export const callQuery = (callId: string) =>
  queryOptions({
    queryKey: ["calls", "one", callId],
    queryFn: async () => {
      const row = unwrap<CallSession | null>(await supabase.from("call_sessions").select(CALL_SELECT).eq("id", callId).maybeSingle());
      if (!row) throw new Error("Call not found");
      return (await signPeople([row]))[0] ?? row;
    },
  });

/** Calls ringing for the signed-in creator right now. */
export const incomingCallsQuery = queryOptions({
  queryKey: ["calls", "incoming"],
  queryFn: async () => {
    const id = await currentUserId();
    if (!id) return [];
    const since = new Date(Date.now() - 45_000).toISOString();
    const rows = unwrap<CallSession[]>(
      await supabase.from("call_sessions").select(CALL_SELECT).eq("creator_id", id).eq("status", "ringing").gte("created_at", since).limit(1),
    );
    return signPeople(rows);
  },
});

export const CALLS_PAGE = 20;
export const callHistoryQuery = (page: number) =>
  queryOptions({
    queryKey: ["calls", "history", page],
    queryFn: async () => {
      const id = await currentUserId();
      if (!id) return [];
      const rows = unwrap<CallSession[]>(
        await supabase
          .from("call_sessions")
          .select(CALL_SELECT)
          .or(`caller_id.eq.${id},creator_id.eq.${id}`)
          .order("created_at", { ascending: false })
          .order("id")
          .range(page * CALLS_PAGE, page * CALLS_PAGE + CALLS_PAGE - 1),
      );
      return signPeople(rows);
    },
  });

export const callingPackagesQuery = queryOptions({
  queryKey: ["calls", "packages"],
  queryFn: async () =>
    unwrap<CallingPackage[]>(
      await supabase.from("calling_packages").select("id, name, coins, price_paise, is_active, sort_order").order("sort_order"),
    ),
});

// ---------- blocked callers ----------
export const blockedCallersQuery = queryOptions({
  queryKey: ["calls", "blocked"],
  queryFn: async () => {
    const id = await currentUserId();
    if (!id) return [];
    const rows = unwrap<{ blocked: Person | null }[]>(
      await supabase
        .from("call_blocks")
        .select(`blocked:profiles!call_blocks_blocked_id_fkey(${PERSON})`)
        .eq("creator_id", id)
        .order("created_at", { ascending: false })
        .limit(200),
    );
    const people = rows.map((row) => row.blocked).filter((p): p is Person => p !== null);
    return signMedia(people);
  },
});

export async function setCallerBlocked(blockedId: string, blocked: boolean): Promise<void> {
  const id = await currentUserId();
  if (!id) throw new Error("Please sign in again.");
  if (blocked) {
    const result = await supabase.from("call_blocks").upsert({ creator_id: id, blocked_id: blockedId }, { ignoreDuplicates: true });
    if (result.error) throw new Error(result.error.message);
  } else {
    const result = await supabase.from("call_blocks").delete().eq("creator_id", id).eq("blocked_id", blockedId);
    if (result.error) throw new Error(result.error.message);
  }
}

// ---------- creator earnings from calls ----------
export type CallStats = {
  audio_earned: number;
  video_earned: number;
  coins_charged: number;
  commission: number;
  total_minutes: number;
  completed_calls: number;
  avg_seconds: number;
};
export const callStatsQuery = queryOptions({
  queryKey: ["calls", "stats"],
  queryFn: async () => unwrap<CallStats>(await supabase.rpc("creator_call_stats")),
});

// ---------- admin ----------
export type AdminCallStats = {
  live_calls: number;
  completed_calls: number;
  missed_or_declined: number;
  total_minutes: number;
  coins_charged: number;
  creator_earned: number;
  refunded_calls: number;
  creators_available: number;
  open_call_reports: number;
};
export const adminCallStatsQuery = queryOptions({
  queryKey: ["admin", "calls", "stats"],
  queryFn: async () => unwrap<AdminCallStats>(await supabase.rpc("admin_call_stats")),
});
export const adminCallsQuery = queryOptions({
  queryKey: ["admin", "calls", "list"],
  queryFn: async () =>
    signPeople(
      unwrap<CallSession[]>(
        await supabase.from("call_sessions").select(CALL_SELECT).order("created_at", { ascending: false }).order("id").limit(50),
      ),
    ),
});
export const adminCallingPackagesQuery = callingPackagesQuery;
export const callsAdmin = {
  endCall: async (callId: string, note: string) => {
    unwrap(await supabase.rpc("admin_end_call", { _id: callId, _note: note }));
  },
  savePackage: async (pack: Omit<CallingPackage, "id"> & { id?: string }) => {
    const { id, ...values } = pack;
    const result = id ? await supabase.from("calling_packages").update(values).eq("id", id) : await supabase.from("calling_packages").insert(values);
    if (result.error) throw new Error(result.error.message);
  },
};
