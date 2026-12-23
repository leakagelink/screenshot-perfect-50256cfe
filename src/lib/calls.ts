import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { currentUserId } from "./api";
import { signMedia } from "./media";

// Calling data access. Reads and member actions use the browser client, so row-level security
// decides access; billing itself only happens inside database functions.

const db = supabase;

function unwrap<T>(result: { data: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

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

const PERSON = "id, username, display_name, avatar_url";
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
        await db
          .from("creator_call_settings")
          .select("user_id, audio_enabled, video_enabled, availability, min_balance_coins")
          .eq("user_id", userId)
          .maybeSingle(),
      ),
    staleTime: 15_000,
  });

export async function saveCallSettings(input: Omit<CallSettings, "user_id">): Promise<void> {
  unwrap(
    await db.rpc("set_call_settings", {
      _audio: input.audio_enabled,
      _video: input.video_enabled,
      _availability: input.availability,
      _min_balance: input.min_balance_coins,
    }),
  );
}

export async function startCall(creatorId: string, kind: CallKind): Promise<string> {
  return unwrap<string>(await db.rpc("start_call", { _creator_id: creatorId, _kind: kind }));
}

export async function respondToCall(callId: string, accept: boolean): Promise<string> {
  return unwrap<string>(await db.rpc("respond_call", { _id: callId, _accept: accept }));
}

export const callQuery = (callId: string) =>
  queryOptions({
    queryKey: ["calls", "one", callId],
    queryFn: async () => {
      const row = unwrap<CallSession | null>(await db.from("call_sessions").select(CALL_SELECT).eq("id", callId).maybeSingle());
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
      await db.from("call_sessions").select(CALL_SELECT).eq("creator_id", id).eq("status", "ringing").gte("created_at", since).limit(1),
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
        await db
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
      await db.from("calling_packages").select("id, name, coins, price_paise, is_active, sort_order").order("sort_order"),
    ),
});

// ---------- blocked callers ----------
export const blockedCallersQuery = queryOptions({
  queryKey: ["calls", "blocked"],
  queryFn: async () => {
    const id = await currentUserId();
    if (!id) return [];
    const rows = unwrap<{ blocked: Person | null }[]>(
      await db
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
    const result = await db.from("call_blocks").upsert({ creator_id: id, blocked_id: blockedId }, { ignoreDuplicates: true });
    if (result.error) throw new Error(result.error.message);
  } else {
    const result = await db.from("call_blocks").delete().eq("creator_id", id).eq("blocked_id", blockedId);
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
  queryFn: async () => unwrap<CallStats>(await db.rpc("creator_call_stats")),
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
  queryFn: async () => unwrap<AdminCallStats>(await db.rpc("admin_call_stats")),
});
export const adminCallsQuery = queryOptions({
  queryKey: ["admin", "calls", "list"],
  queryFn: async () =>
    signPeople(
      unwrap<CallSession[]>(
        await db.from("call_sessions").select(CALL_SELECT).order("created_at", { ascending: false }).order("id").limit(50),
      ),
    ),
});
export const adminCallingPackagesQuery = callingPackagesQuery;
export const callsAdmin = {
  endCall: async (callId: string, note: string) => {
    unwrap(await db.rpc("admin_end_call", { _id: callId, _note: note }));
  },
  savePackage: async (pack: Omit<CallingPackage, "id"> & { id?: string }) => {
    const { id, ...values } = pack;
    const result = id ? await db.from("calling_packages").update(values).eq("id", id) : await db.from("calling_packages").insert(values);
    if (result.error) throw new Error(result.error.message);
  },
};
