import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { closeRoom, livekitConfig, participantToken, roomIdentities } from "./livekit.server";

// The calling tables are not in the generated database types until the Phase 3 database change
// is applied, so these calls go through an untyped view of the same clients.
type Loose = SupabaseClient;

export type CallState = {
  id: string;
  status: string;
  kind: "audio" | "video";
  room_name: string;
  caller_id: string;
  creator_id: string;
  rate_per_minute: number;
  connected_at: string | null;
  ended_at: string | null;
  end_reason: string | null;
  billed_minutes: number;
  coins_charged: number;
  refunded: boolean;
  /** Only sent to the caller. */
  caller_balance: number | null;
  server_now: string;
};

const input = (d: unknown) => z.object({ callId: z.string().uuid() }).parse(d);
const LIVE = ["ringing", "accepted", "active"];

type CallRow = { id: string; status: string; kind: "audio" | "video"; room_name: string; caller_id: string; creator_id: string };

async function loadCall(supabase: Loose, callId: string, userId: string): Promise<CallRow | null> {
  const { data, error } = await supabase
    .from("call_sessions")
    .select("id, status, kind, room_name, caller_id, creator_id")
    .eq("id", callId)
    .maybeSingle();
  if (error) console.error("loadCall", error.message);
  const row = data as CallRow | null;
  return row && (row.caller_id === userId || row.creator_id === userId) ? row : null;
}

/** Whether the calling service keys are set. */
export const callingConfigured = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({ configured: livekitConfig() !== null }));

/** A short-lived pass into the call room, only for the two people on an answered call. */
export const getCallToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input)
  .handler(async ({ data, context }) => {
    const config = livekitConfig();
    if (!config) return { ok: false as const, error: "Calling is not set up yet." };
    const call = await loadCall(context.supabase as unknown as Loose, data.callId, context.userId);
    if (!call) return { ok: false as const, error: "Call not found." };
    if (call.status !== "accepted" && call.status !== "active") {
      return { ok: false as const, error: "This call is not in progress." };
    }
    const token = await participantToken(config, {
      room: call.room_name,
      identity: context.userId,
      name: context.userId === call.caller_id ? "Caller" : "Creator",
      kind: call.kind,
    });
    return { ok: true as const, token, url: config.wsUrl };
  });

/**
 * The heartbeat both phones send during a call. The server asks the calling service who is really
 * in the room, then the database starts, continues or stops billing on its own clock.
 */
export const syncCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input)
  .handler(async ({ data, context }): Promise<{ ok: true; call: CallState } | { ok: false; error: string }> => {
    const call = await loadCall(context.supabase as unknown as Loose, data.callId, context.userId);
    if (!call) return { ok: false, error: "Call not found." };
    const config = livekitConfig();
    let callerPresent = false;
    let creatorPresent = false;
    if (call.status === "accepted" || call.status === "active") {
      if (!config) return { ok: false, error: "Calling is not set up yet." };
      const identities = await roomIdentities(config, call.room_name);
      if (identities === null) return { ok: false, error: "The calling service did not respond." };
      callerPresent = identities.includes(call.caller_id);
      creatorPresent = identities.includes(call.creator_id);
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await (supabaseAdmin as unknown as Loose).rpc("_call_sync", {
      _id: call.id,
      _caller_present: callerPresent,
      _creator_present: creatorPresent,
    });
    if (result.error) {
      console.error("syncCall", result.error.message);
      return { ok: false, error: "We couldn't update this call." };
    }
    const state = result.data as CallState;
    if (config && LIVE.includes(call.status) && !LIVE.includes(state.status)) await closeRoom(config, call.room_name);
    return { ok: true, call: { ...state, caller_balance: context.userId === state.caller_id ? state.caller_balance : null } };
  });

/** Hang up, decline or cancel. The database bills a connected call up to this moment. */
export const hangUpCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input)
  .handler(async ({ data, context }) => {
    const call = await loadCall(context.supabase as unknown as Loose, data.callId, context.userId);
    if (!call) return { ok: false as const, error: "Call not found." };
    const result = await (context.supabase as unknown as Loose).rpc("end_call", { _id: call.id });
    if (result.error) return { ok: false as const, error: result.error.message };
    const config = livekitConfig();
    if (config && call.status !== "ringing") await closeRoom(config, call.room_name);
    return { ok: true as const, status: result.data as string };
  });
