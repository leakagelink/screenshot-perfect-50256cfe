import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PhoneIncoming, PhoneOutgoing, Phone, Video } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState, ListSkeleton, Page, PageTitle, RouteError } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { UserAvatar } from "@/components/user-avatar";
import { useCallingReady } from "@/hooks/use-calling";
import { useMe } from "@/hooks/use-me";
import { DEFAULT_BRAND } from "@/lib/brand";
import { callStatusLabel, formatDuration } from "@/lib/call-rules";
import {
  blockedCallersQuery,
  callHistoryQuery,
  callingPackagesQuery,
  callRatesQuery,
  CALLS_PAGE,
  callSettingsQuery,
  saveCallSettings,
  setCallerBlocked,
  type CallRates,
  type CallSettings,
} from "@/lib/calls";
import { walletQuery } from "@/lib/economy";
import { formatCoins, formatInr } from "@/lib/economy-rules";
import { timeAgo } from "@/lib/rules";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/calls")({
  validateSearch: (search: Record<string, unknown>): { page?: number } => {
    const page = Number(search["page"]);
    return Number.isInteger(page) && page > 0 ? { page } : {};
  },
  head: () => ({
    meta: [
      { title: `Calls — ${DEFAULT_BRAND}` },
      { name: "description", content: "Your call history, calling recharge packs and creator call settings." },
      { property: "og:title", content: `Calls — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Your call history, calling recharge packs and creator call settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  component: Calls,
});

function Calls() {
  const me = useMe();
  const ready = useCallingReady();
  const rates = useQuery(callRatesQuery);
  return (
    <Page>
      <PageTitle title="Calls" />
      {!ready ? (
        <p role="status" className="mb-5 rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Calling is not switched on yet: the calling service has not been connected. Call buttons appear on creator profiles
          once it is.
        </p>
      ) : null}
      {rates.data ? (
        <p className="mb-5 text-sm text-muted-foreground">
          Audio calls cost {formatCoins(rates.data.audio)} coins a minute and video calls {formatCoins(rates.data.video)}. Nothing
          is charged while a call rings; each minute is charged when it starts.
        </p>
      ) : null}
      {me.profile.is_creator && rates.data ? <CreatorSettings userId={me.id} rates={rates.data} /> : null}
      <Recharge />
      <History />
      {me.profile.is_creator ? <Blocked /> : null}
    </Page>
  );
}

function CreatorSettings({ userId, rates }: { userId: string; rates: CallRates }) {
  const settings = useQuery(callSettingsQuery(userId));
  if (settings.isPending) return <ListSkeleton rows={1} />;
  if (settings.error) return <p className="text-sm text-destructive">{settings.error.message}</p>;
  return <SettingsForm key={JSON.stringify(settings.data)} userId={userId} rates={rates} initial={settings.data} />;
}

const AVAILABILITY: { id: CallSettings["availability"]; label: string }[] = [
  { id: "available", label: "Available" },
  { id: "busy", label: "Busy" },
  { id: "offline", label: "Offline" },
];

function SettingsForm({ userId, rates, initial }: { userId: string; rates: CallRates; initial: CallSettings | null }) {
  const queryClient = useQueryClient();
  const [audio, setAudio] = useState(initial?.audio_enabled ?? false);
  const [video, setVideo] = useState(initial?.video_enabled ?? false);
  const [availability, setAvailability] = useState<CallSettings["availability"]>(initial?.availability ?? "offline");
  const [minBalance, setMinBalance] = useState(String(initial?.min_balance_coins ?? 0));
  const save = useMutation({
    mutationFn: () =>
      saveCallSettings({ audio_enabled: audio, video_enabled: video, availability, min_balance_coins: Math.floor(Number(minBalance) || 0) }),
    onSuccess: () => {
      toast.success("Call settings saved");
      void queryClient.invalidateQueries({ queryKey: ["calls", "settings", userId] });
    },
    onError: (error) => toast.error(error.message),
  });
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }
  return (
    <form onSubmit={onSubmit} className="mb-6 rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">Take calls from your audience</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        You earn {rates.creatorSharePct}% of each minute's coins as pending earnings. You must be {rates.minAge} or older. Calls
        are not recorded; you can end any call, report it and block the caller.
      </p>
      <div className="mt-4 space-y-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Label htmlFor="call-audio">Audio calls · {formatCoins(rates.audio)} coins/min</Label>
          <Switch id="call-audio" checked={audio} onCheckedChange={setAudio} />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Label htmlFor="call-video">Video calls · {formatCoins(rates.video)} coins/min</Label>
          <Switch id="call-video" checked={video} onCheckedChange={setVideo} />
        </div>
        <fieldset>
          <legend className="text-sm font-medium">Availability</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {AVAILABILITY.map((item) => (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant={availability === item.id ? "default" : "secondary"}
                aria-pressed={availability === item.id}
                className="rounded-full"
                onClick={() => setAvailability(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Calls only ring while you are Available and have this app open.</p>
        </fieldset>
        <div>
          <Label htmlFor="call-min">Minimum coins a caller must have</Label>
          <Input
            id="call-min"
            type="number"
            inputMode="numeric"
            min={0}
            max={100000}
            value={minBalance}
            onChange={(event) => setMinBalance(event.target.value)}
            className="mt-1.5 max-w-40"
          />
        </div>
      </div>
      <Button type="submit" className="mt-4 bg-brand-gradient" disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Save call settings"}
      </Button>
    </form>
  );
}

function Recharge() {
  const packs = useQuery(callingPackagesQuery);
  const wallet = useQuery(walletQuery);
  return (
    <section className="mb-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <h2 className="text-lg font-bold">Calling recharge</h2>
        <p className="text-sm text-muted-foreground">
          Balance:{" "}
          <span className="font-semibold text-foreground">
            {wallet.data ? formatCoins(wallet.data.coins + wallet.data.bonus_coins) : "…"} coins
          </span>
        </p>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Payments are not set up yet, so packs cannot be bought. Past purchases are in your{" "}
        <Link to="/wallet" className="font-medium text-primary underline-offset-4 hover:underline">
          Wallet
        </Link>
        .
      </p>
      {packs.isPending ? <ListSkeleton rows={1} /> : null}
      {packs.error ? <p className="mt-2 text-sm text-destructive">{packs.error.message}</p> : null}
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(packs.data ?? [])
          .filter((pack) => pack.is_active)
          .map((pack) => (
            <li key={pack.id} className="rounded-2xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">{pack.name}</p>
              <p className="font-display text-xl font-bold">{formatCoins(pack.coins)} coins</p>
              <Button size="sm" className="mt-3 w-full" disabled>
                {formatInr(pack.price_paise)}
              </Button>
            </li>
          ))}
      </ul>
    </section>
  );
}

function History() {
  const me = useMe();
  const { page = 0 } = Route.useSearch();
  const { data, isPending, error } = useQuery(callHistoryQuery(page));
  return (
    <section className="mb-6">
      <h2 className="text-lg font-bold">Call history</h2>
      <div className="mt-3">
        {isPending ? <ListSkeleton rows={3} /> : null}
        {error ? <p className="text-sm text-destructive">{error.message}</p> : null}
        {data && data.length === 0 && page === 0 ? (
          <EmptyState icon={Phone} title="No calls yet" text="Calls you make or receive will be listed here with their receipts." />
        ) : null}
        {data && data.length > 0 ? (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {data.map((call) => {
              const outgoing = call.caller_id === me.id;
              const other = (outgoing ? call.creator : call.caller) ?? { display_name: "Member", username: null, avatar_url: null };
              const seconds =
                call.connected_at && call.ended_at ? (Date.parse(call.ended_at) - Date.parse(call.connected_at)) / 1000 : 0;
              const Direction = outgoing ? PhoneOutgoing : PhoneIncoming;
              return (
                <li key={call.id}>
                  <Link
                    to="/call/$callId"
                    params={{ callId: call.id }}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3 transition-colors hover:bg-accent"
                  >
                    <UserAvatar person={other} className="size-10" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{other.display_name || `@${other.username ?? "member"}`}</span>
                      <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <Direction className="size-3.5 shrink-0" />
                        {call.kind === "video" ? <Video className="size-3.5 shrink-0" /> : null}
                        {callStatusLabel(call.status)}
                        {call.connected_at ? ` · ${formatDuration(seconds)}` : ""} · {timeAgo(call.created_at)}
                      </span>
                    </span>
                    <span className={cn("text-sm font-semibold", !outgoing && call.creator_earned > 0 && "text-success")}>
                      {call.refunded
                        ? "Refunded"
                        : outgoing
                          ? call.coins_charged > 0
                            ? `-${formatCoins(call.coins_charged)}`
                            : ""
                          : call.creator_earned > 0
                            ? `+${formatCoins(call.creator_earned)}`
                            : ""}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
        <div className="mt-3 flex justify-between">
          {page > 0 ? (
            <Button asChild variant="secondary" size="sm">
              <Link to="/calls" search={page > 1 ? { page: page - 1 } : {}}>
                Newer
              </Link>
            </Button>
          ) : (
            <span />
          )}
          {data && data.length === CALLS_PAGE ? (
            <Button asChild variant="secondary" size="sm">
              <Link to="/calls" search={{ page: page + 1 }}>
                Older
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Blocked() {
  const { data } = useQuery(blockedCallersQuery);
  const queryClient = useQueryClient();
  const unblock = useMutation({
    mutationFn: (id: string) => setCallerBlocked(id, false),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["calls", "blocked"] }),
    onError: (error) => toast.error(error.message),
  });
  if (!data || data.length === 0) return null;
  return (
    <section>
      <h2 className="text-lg font-bold">Blocked callers</h2>
      <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
        {data.map((person) => (
          <li key={person.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
            <UserAvatar person={person} className="size-9" />
            <span className="truncate text-sm font-medium">{person.display_name || `@${person.username ?? "member"}`}</span>
            <Button size="sm" variant="secondary" disabled={unblock.isPending} onClick={() => unblock.mutate(person.id)}>
              Unblock
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
