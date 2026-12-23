// Client copies of the calling rules the database enforces (start_call, _call_bill, _call_finish).
// Used only to show estimates; the server clock and the database decide what is charged.

export const RING_SECONDS = 45;
export const LIVE_STATUSES = ["ringing", "accepted", "active"] as const;

/** While a call is running, every minute that has started is charged at its start. */
export function minutesStarted(connectedSeconds: number): number {
  return Math.floor(Math.max(connectedSeconds, 0) / 60) + 1;
}

/** When a call ends, the bill covers the minutes actually used, at least one. */
export function finalBillableMinutes(connectedSeconds: number): number {
  return Math.max(Math.ceil(Math.max(connectedSeconds, 0) / 60), 1);
}

export function callCost(minutes: number, ratePerMinute: number): number {
  return minutes * ratePerMinute;
}

/** The creator's share is worked out per minute and rounded down. */
export function creatorCallEarning(ratePerMinute: number, sharePct: number, minutes: number): number {
  return Math.floor((ratePerMinute * sharePct) / 100) * minutes;
}

/** A connected call shorter than the grace period is refunded in full. */
export function isRefundedAsTooShort(connectedSeconds: number, graceSeconds: number): boolean {
  return connectedSeconds < graceSeconds;
}

/** Coins a caller needs before a call can start: one minute, or the creator's minimum if higher. */
export function coinsNeededToStart(ratePerMinute: number, creatorMinimum: number): number {
  return Math.max(ratePerMinute, creatorMinimum);
}

/** Talk time left: what remains of the minutes already paid plus the minutes the balance can still buy. */
export function remainingCallSeconds(input: {
  connectedSeconds: number;
  billedMinutes: number;
  balance: number;
  ratePerMinute: number;
}): number {
  const paidLeft = Math.max(input.billedMinutes * 60 - input.connectedSeconds, 0);
  const affordable = input.ratePerMinute > 0 ? Math.floor(input.balance / input.ratePerMinute) : 0;
  return Math.floor(paidLeft) + affordable * 60;
}

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(Math.floor(totalSeconds), 0);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

const STATUS_LABEL: Record<string, string> = {
  ringing: "Ringing",
  accepted: "Connecting",
  active: "In call",
  ended: "Completed",
  rejected: "Declined",
  cancelled: "Cancelled",
  missed: "Missed",
  failed: "Did not connect",
};
export function callStatusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status;
}

const END_REASON: Record<string, string> = {
  hung_up: "The call was ended.",
  insufficient_balance: "The call ended because the caller ran out of coins.",
  disconnected: "The connection was lost. Only the time you were both connected was charged.",
  declined: "The creator declined the call. Nothing was charged.",
  cancelled: "The call was cancelled before it was answered. Nothing was charged.",
  no_answer: "No answer. Nothing was charged.",
  not_connected: "The call could not connect. Nothing was charged.",
  hung_up_before_connecting: "The call ended before it connected. Nothing was charged.",
  ended_by_admin: "This call was ended by the team.",
};
export function callEndText(reason: string | null): string {
  return (reason && END_REASON[reason]) || "The call has ended.";
}
