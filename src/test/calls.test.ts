import { describe, expect, it } from "vitest";

import {
  callCost,
  coinsNeededToStart,
  creatorCallEarning,
  finalBillableMinutes,
  formatDuration,
  isRefundedAsTooShort,
  minutesStarted,
  remainingCallSeconds,
} from "@/lib/call-rules";
import { participantToken, signLiveKitToken } from "@/lib/livekit.server";

describe("call billing", () => {
  it("charges each started minute while the call runs", () => {
    expect(minutesStarted(0)).toBe(1);
    expect(minutesStarted(59)).toBe(1);
    expect(minutesStarted(60)).toBe(2);
    expect(minutesStarted(130)).toBe(3);
  });

  it("bills the minutes actually used when the call ends", () => {
    expect(finalBillableMinutes(5)).toBe(1);
    expect(finalBillableMinutes(60)).toBe(1);
    expect(finalBillableMinutes(61)).toBe(2);
  });

  it("uses 9 coins a minute for audio and 60 for video", () => {
    expect(callCost(3, 9)).toBe(27);
    expect(callCost(3, 60)).toBe(180);
  });

  it("gives the creator the configured share of every minute, rounded down", () => {
    expect(creatorCallEarning(9, 50, 3)).toBe(12);
    expect(creatorCallEarning(60, 50, 3)).toBe(90);
  });

  it("refunds a call that drops inside the grace period", () => {
    expect(isRefundedAsTooShort(4, 10)).toBe(true);
    expect(isRefundedAsTooShort(10, 10)).toBe(false);
  });

  it("needs one minute of coins, or the creator's minimum if that is higher", () => {
    expect(coinsNeededToStart(9, 0)).toBe(9);
    expect(coinsNeededToStart(9, 100)).toBe(100);
  });

  it("estimates talk time left from paid time and balance", () => {
    expect(remainingCallSeconds({ connectedSeconds: 20, billedMinutes: 1, balance: 18, ratePerMinute: 9 })).toBe(160);
    expect(remainingCallSeconds({ connectedSeconds: 20, billedMinutes: 1, balance: 8, ratePerMinute: 9 })).toBe(40);
  });

  it("shows durations as minutes and seconds", () => {
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(3725)).toBe("1:02:05");
  });
});

describe("call room passes", () => {
  const config = { apiKey: "key", apiSecret: "secret", wsUrl: "wss://x", httpUrl: "https://x" };
  const decode = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString()) as Record<string, unknown>;

  it("is signed with the secret and expires", async () => {
    const token = await signLiveKitToken(config, { identity: "u1", ttlSeconds: 120, video: { room: "r" }, now: 1_000_000 });
    const [header, payload, signature] = token.split(".") as [string, string, string];
    const { createHmac } = await import("node:crypto");
    expect(signature).toBe(createHmac("sha256", "secret").update(`${header}.${payload}`).digest("base64url"));
    expect(decode(payload)).toMatchObject({ iss: "key", sub: "u1", exp: 1120 });
  });

  it("lets an audio caller join one room with a microphone only", async () => {
    const token = await participantToken(config, { room: "call-1", identity: "u1", name: "Caller", kind: "audio" });
    const video = decode(token.split(".")[1] ?? "")["video"];
    expect(video).toMatchObject({ room: "call-1", roomJoin: true, canPublishSources: ["microphone"] });
    expect(video).not.toHaveProperty("roomAdmin");
  });
});
