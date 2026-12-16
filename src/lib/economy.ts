import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { signMedia } from "./media";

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

function unwrap<T>(result: { data: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}
function check(result: { error: { message: string } | null }): void {
  if (result.error) throw new Error(result.error.message);
}

async function uid(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Please sign in again.");
  return id;
}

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
    const id = await uid();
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
      const id = await uid();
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
    const id = await uid();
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
    const id = await uid();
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
    const id = await uid();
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
    const id = await uid();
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
