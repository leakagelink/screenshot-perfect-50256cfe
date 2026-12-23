import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { ListSkeleton } from "@/components/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { adminActions } from "@/lib/api";
import { callStatusLabel, formatDuration, LIVE_STATUSES } from "@/lib/call-rules";
import { adminCallsQuery, adminCallStatsQuery, callingPackagesQuery, callRatesQuery, callsAdmin, type CallingPackage } from "@/lib/calls";
import { formatCoins, formatInr } from "@/lib/economy-rules";
import { timeAgo } from "@/lib/rules";

function useCallAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () => {
      toast.success("Done");
      void queryClient.invalidateQueries({ queryKey: ["admin", "calls"] });
      void queryClient.invalidateQueries({ queryKey: ["calls", "packages"] });
      void queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (error) => toast.error(error.message),
  });
}

export function CallsTab() {
  return (
    <div className="space-y-5">
      <Stats />
      <RecentCalls />
      <Rates />
      <Packs />
    </div>
  );
}

function Stats() {
  const { data, isPending, error } = useQuery(adminCallStatsQuery);
  if (isPending) return <ListSkeleton rows={2} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  const cards = [
    { label: "Calls in progress", value: formatCoins(data.live_calls) },
    { label: "Completed calls", value: formatCoins(data.completed_calls) },
    { label: "Minutes billed", value: formatCoins(data.total_minutes) },
    { label: "Coins spent on calls", value: formatCoins(data.coins_charged) },
    { label: "Creator earnings (coins)", value: formatCoins(data.creator_earned) },
    { label: "Platform share (coins)", value: formatCoins(data.coins_charged - data.creator_earned) },
    { label: "Missed, declined or failed", value: formatCoins(data.missed_or_declined) },
    { label: "Refunded short calls", value: formatCoins(data.refunded_calls) },
    { label: "Creators available now", value: formatCoins(data.creators_available) },
    { label: "Open call reports", value: formatCoins(data.open_call_reports) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {cards.map((card) => (
        <div key={card.label} className="rounded-2xl border border-border bg-card p-4">
          <dd className="font-display text-xl font-bold">{card.value}</dd>
          <dt className="mt-1 text-sm text-muted-foreground">{card.label}</dt>
        </div>
      ))}
    </dl>
  );
}

function RecentCalls() {
  const { data, isPending, error } = useQuery(adminCallsQuery);
  const action = useCallAction();
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">Recent calls</h2>
      <p className="mt-1 text-sm text-muted-foreground">The latest 50 calls. Ending a call bills it up to that moment.</p>
      {isPending ? <ListSkeleton rows={2} /> : null}
      {error ? <p className="mt-2 text-sm text-destructive">{error.message}</p> : null}
      {data && data.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No calls yet.</p> : null}
      <ul className="mt-3 divide-y divide-border">
        {(data ?? []).map((call) => {
          const live = (LIVE_STATUSES as readonly string[]).includes(call.status);
          const seconds = call.connected_at && call.ended_at ? (Date.parse(call.ended_at) - Date.parse(call.connected_at)) / 1000 : 0;
          return (
            <li key={call.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  @{call.caller?.username ?? "member"} → @{call.creator?.username ?? "creator"} · {call.kind}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {timeAgo(call.created_at)}
                  {call.connected_at ? ` · ${formatDuration(seconds)} · ${call.billed_minutes} min` : ""} ·{" "}
                  {call.refunded ? "refunded" : `${formatCoins(call.coins_charged)} coins, creator ${formatCoins(call.creator_earned)}`}
                  {call.end_reason ? ` · ${call.end_reason.replaceAll("_", " ")}` : ""}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <Badge variant={live ? "default" : "outline"}>{callStatusLabel(call.status)}</Badge>
                {live ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={action.isPending}
                    onClick={() => action.mutate(() => callsAdmin.endCall(call.id, "Ended from admin"))}
                  >
                    End
                  </Button>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Rates() {
  const { data } = useQuery(callRatesQuery);
  const action = useCallAction();
  if (!data) return <ListSkeleton rows={1} />;
  const rows = [
    { setting: "call_audio_coins_per_minute", label: "Audio call (coins per minute)", value: data.audio },
    { setting: "call_video_coins_per_minute", label: "Video call (coins per minute)", value: data.video },
    { setting: "call_creator_share_pct", label: "Creator share of call coins (%)", value: data.creatorSharePct },
    { setting: "call_grace_seconds", label: "Full refund if a call lasts under (seconds)", value: data.graceSeconds },
    { setting: "call_min_age", label: "Minimum age to make or take calls", value: data.minAge },
  ];
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">Calling rates and rules</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The per-minute rates come from your brief. The creator share is confirmed at 50%. The refund window and minimum age are editable drafts; confirm
        them before launch. Changes apply to new calls only.
      </p>
      <div className="mt-4 space-y-3">
        {rows.map((row) => (
          <RateField
            key={`${row.setting}:${row.value}`}
            label={row.label}
            initial={row.value}
            pending={action.isPending}
            onSave={(value) => action.mutate(() => adminActions.setSetting(row.setting, value))}
          />
        ))}
      </div>
    </section>
  );
}

function RateField({ label, initial, pending, onSave }: { label: string; initial: number; pending: boolean; onSave: (value: number) => void }) {
  const [value, setValue] = useState(String(initial));
  const number = Number(value);
  const id = `rate-${label}`;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <Input id={id} type="number" inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} className="mt-1.5" />
      </div>
      <Button variant="secondary" disabled={pending || value.trim() === "" || !Number.isFinite(number) || number === initial} onClick={() => onSave(number)}>
        Save
      </Button>
    </div>
  );
}

function Packs() {
  const { data, isPending } = useQuery(callingPackagesQuery);
  const action = useCallAction();
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">Calling recharge packs</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Coin amounts come from your brief; the prices are editable drafts. Members cannot buy packs until payments are set up.
      </p>
      {isPending ? <ListSkeleton rows={2} /> : null}
      <ul className="mt-3 divide-y divide-border">
        {(data ?? []).map((pack) => (
          <PackRow key={`${pack.id}:${pack.coins}:${pack.price_paise}:${pack.is_active}`} pack={pack} pending={action.isPending} onSave={(next) => action.mutate(() => callsAdmin.savePackage(next))} />
        ))}
      </ul>
    </section>
  );
}

function PackRow({ pack, pending, onSave }: { pack: CallingPackage; pending: boolean; onSave: (pack: CallingPackage) => void }) {
  const [coins, setCoins] = useState(String(pack.coins));
  const [rupees, setRupees] = useState(String(pack.price_paise / 100));
  const [active, setActive] = useState(pack.is_active);
  const nextCoins = Math.floor(Number(coins));
  const nextPaise = Math.round(Number(rupees) * 100);
  const valid = nextCoins > 0 && nextPaise >= 100;
  const changed = nextCoins !== pack.coins || nextPaise !== pack.price_paise || active !== pack.is_active;
  return (
    <li className="grid grid-cols-2 items-end gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_7rem_7rem_auto_auto]">
      <p className="col-span-2 text-sm font-medium sm:col-span-1">
        {pack.name}
        <span className="block text-xs font-normal text-muted-foreground">
          {formatCoins(pack.coins)} coins · {formatInr(pack.price_paise)}
        </span>
      </p>
      <div>
        <Label htmlFor={`coins-${pack.id}`}>Coins</Label>
        <Input id={`coins-${pack.id}`} type="number" min={1} value={coins} onChange={(event) => setCoins(event.target.value)} className="mt-1" />
      </div>
      <div>
        <Label htmlFor={`price-${pack.id}`}>Price (₹)</Label>
        <Input id={`price-${pack.id}`} type="number" min={1} value={rupees} onChange={(event) => setRupees(event.target.value)} className="mt-1" />
      </div>
      <div className="flex items-center gap-2 pb-2">
        <Switch id={`active-${pack.id}`} checked={active} onCheckedChange={setActive} />
        <Label htmlFor={`active-${pack.id}`}>On sale</Label>
      </div>
      <Button
        variant="secondary"
        disabled={pending || !valid || !changed}
        onClick={() => onSave({ ...pack, coins: nextCoins, price_paise: nextPaise, is_active: active })}
      >
        Save
      </Button>
    </li>
  );
}
