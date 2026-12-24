import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Clock, Coins, Eye, Film, Heart, TrendingUp, UserPlus, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { toast } from "sonner";

import { StudioInsights } from "@/components/studio-insights";
import { EmptyState, ListSkeleton, Page, PageTitle, RouteError, RouteNotFound } from "@/components/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useMe } from "@/hooks/use-me";
import { DEFAULT_BRAND } from "@/lib/brand";
import { formatDuration } from "@/lib/call-rules";
import { callStatsQuery } from "@/lib/calls";
import {
  applyForMonetization,
  economySettingsQuery,
  myWithdrawalsQuery,
  requestWithdrawal,
  studioStatsQuery,
  videoReportQuery,
  walletQuery,
} from "@/lib/economy";
import { formatCoins, formatInr, withdrawalValuePaise } from "@/lib/economy-rules";
import { formatCount, timeAgo } from "@/lib/rules";
import { cn } from "@/lib/utils";

const RANGES = [7, 30, 90] as const;

export const Route = createFileRoute("/_authenticated/_app/studio")({
  validateSearch: (search: Record<string, unknown>): { days?: number } => {
    const days = Number(search["days"]);
    return days === 7 || days === 90 ? { days } : {};
  },
  loaderDeps: ({ search }) => ({ days: search.days ?? 30 }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(studioStatsQuery(deps.days)),
      context.queryClient.ensureQueryData(walletQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: `Creator Studio — ${DEFAULT_BRAND}` },
      { name: "description", content: "Your views, followers, earnings, video reports and withdrawals." },
      { property: "og:title", content: `Creator Studio — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Your views, followers, earnings, video reports and withdrawals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound what="page" />,
  component: Studio,
});

function Studio() {
  const me = useMe();
  if (!me.profile.is_creator) {
    return (
      <Page>
        <PageTitle title="Creator Studio" />
        <EmptyState
          icon={BadgeCheck}
          title="Creator Studio is for approved creators"
          text="Ask to become a creator in your settings. Once an admin approves you, your stats, gifts and earnings appear here."
          action={
            <Button asChild>
              <Link to="/settings">Go to settings</Link>
            </Button>
          }
        />
      </Page>
    );
  }
  return <StudioDashboard />;
}

const SOURCE_LABEL: Record<string, string> = {
  video: "Video monetization",
  gift: "Gifts",
  audio_call: "Audio calls",
  video_call: "Video calls",
  collaboration: "Brand collaborations",
  reward: "Other rewards",
};

function StudioDashboard() {
  const { days: picked } = Route.useSearch();
  const days = picked ?? 30;
  const stats = useSuspenseQuery(studioStatsQuery(days));
  const wallet = useSuspenseQuery(walletQuery);
  const settings = useQuery(economySettingsQuery);
  const coinValue = settings.data?.coinValuePaise ?? 0;

  return (
    <Page className="max-w-4xl">
      <PageTitle
        title="Creator Studio"
        action={
          <nav aria-label="Date range" className="flex gap-1">
            {RANGES.map((range) => (
              <Link
                key={range}
                to="/studio"
                search={range === 30 ? {} : { days: range }}
                aria-current={range === days ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground",
                  range === days && "bg-accent text-foreground",
                )}
              >
                {range}d
              </Link>
            ))}
          </nav>
        }
      />

      {stats.isPending ? <ListSkeleton rows={3} /> : null}
      {stats.error ? <p className="text-sm text-destructive">{stats.error.message}</p> : null}
      {stats.data ? (
        <>
          <h2 className="sr-only">Performance</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat icon={Eye} label="Total video views" value={formatCount(stats.data.total_views)} />
            <Stat icon={Users} label={`Profile visits, ${days} days`} value={formatCount(stats.data.profile_visits)} />
            <Stat icon={UserPlus} label={`Followers gained, ${days} days`} value={formatCount(stats.data.followers_gained)} />
            <Stat
              icon={Heart}
              label="Engagement rate"
              value={
                stats.data.total_views > 0
                  ? `${(((stats.data.likes + stats.data.comments) / stats.data.total_views) * 100).toFixed(1)}%`
                  : "—"
              }
            />
          </dl>

          <section className="mt-6 rounded-2xl border border-border bg-card p-4">
            <h2 className="font-semibold">Daily views and earnings</h2>
            <DailyChart data={stats.data.daily} />
          </section>

          <section className="mt-6">
            <h2 className="text-lg font-bold">Earnings</h2>
            <p className="text-sm text-muted-foreground">
              Shown in earned coins{coinValue > 0 ? `; 1 earned coin pays out ${formatInr(coinValue)}` : ""}.
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat icon={Coins} label="Total earnings" value={formatCoins(stats.data.earnings_total)} />
              <Stat icon={Coins} label="Today" value={formatCoins(stats.data.earnings_today)} />
              <Stat icon={Coins} label="This month" value={formatCoins(stats.data.earnings_month)} />
              <Stat icon={BadgeCheck} label="Approved" value={formatCoins(stats.data.earnings_approved)} />
              <Stat icon={Clock} label="Pending approval" value={formatCoins(wallet.data?.earnings_pending ?? 0)} />
              <Stat
                icon={TrendingUp}
                label="Withdrawable"
                value={formatCoins(wallet.data?.earnings_available ?? 0)}
                hint={coinValue > 0 ? formatInr(withdrawalValuePaise(wallet.data?.earnings_available ?? 0, coinValue)) : undefined}
              />
            </dl>
            <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card text-sm">
              {Object.entries(SOURCE_LABEL).map(([key, label]) => (
                <li key={key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-2.5">
                  <span className="truncate text-muted-foreground">
                    {label}
                    {key === "collaboration" ? " (coming soon)" : ""}
                  </span>
                  <span className="font-semibold">{formatCoins(stats.data.by_source[key] ?? 0)}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}

      <CallEarnings />
      <Monetization />
      <Withdrawals coinValue={coinValue} minCoins={settings.data?.minWithdrawalCoins ?? 0} available={wallet.data?.earnings_available ?? 0} />
      <VideoReport />
      <StudioInsights />
    </Page>
  );
}

function CallEarnings() {
  const { data } = useQuery(callStatsQuery);
  if (!data) return null;
  return (
    <section className="mt-6">
      <h2 className="text-lg font-bold">Call earnings</h2>
      <p className="text-sm text-muted-foreground">
        From completed calls, in earned coins. <Link to="/calls" className="font-medium text-primary underline-offset-4 hover:underline">Call settings and history</Link>
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={Coins} label="Audio call earnings" value={formatCoins(data.audio_earned)} />
        <Stat icon={Coins} label="Video call earnings" value={formatCoins(data.video_earned)} />
        <Stat icon={Clock} label="Total call minutes" value={formatCoins(data.total_minutes)} />
        <Stat icon={BadgeCheck} label="Completed calls" value={formatCoins(data.completed_calls)} />
        <Stat icon={Clock} label="Average duration" value={formatDuration(data.avg_seconds)} />
        <Stat icon={Coins} label="Coins callers paid" value={formatCoins(data.coins_charged)} />
        <Stat icon={Coins} label="Platform commission" value={formatCoins(data.commission)} />
        <Stat icon={TrendingUp} label="Your net earnings" value={formatCoins(data.audio_earned + data.video_earned)} />
      </dl>
    </section>
  );
}

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Eye; label: string; value: string; hint?: string | undefined }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <Icon className="size-4 text-primary" />
      <dd className="mt-2 font-display text-2xl font-bold">{value}</dd>
      <dt className="mt-0.5 text-xs text-muted-foreground">{label}</dt>
      {hint ? <p className="mt-0.5 text-xs font-medium text-success">{hint}</p> : null}
    </div>
  );
}

const chartConfig = {
  views: { label: "Views", color: "var(--primary)" },
  earnings: { label: "Earned coins", color: "var(--success)" },
} satisfies ChartConfig;

function DailyChart({ data }: { data: { day: string; views: number; earnings: number }[] }) {
  const rows = data.map((row) => ({
    ...row,
    label: new Date(`${row.day}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
  }));
  return (
    <ChartContainer config={chartConfig} className="mt-3 aspect-auto h-56 w-full">
      <BarChart data={rows}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="views" fill="var(--color-views)" radius={4} />
        <Bar dataKey="earnings" fill="var(--color-earnings)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}

function Monetization() {
  const me = useMe();
  const queryClient = useQueryClient();
  const settings = useQuery(economySettingsQuery);
  const apply = useMutation({
    mutationFn: applyForMonetization,
    onSuccess: () => {
      toast.success("Application sent");
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error) => toast.error(error.message),
  });
  const status = me.profile.monetization_status;
  return (
    <section className="mt-8 rounded-2xl border border-border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Video monetization</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Approved creators earn {formatCoins(settings.data?.videoCoinsPer1000 ?? 0)} coins per 1,000 qualified views. A
            qualified view is a real member watching for at least 3 seconds, counted once per day; your own views, sample
            content don't count. An admin must review earnings for suspicious activity before you can
            withdraw them.
          </p>
        </div>
        <Badge variant={status === "approved" ? "secondary" : status === "rejected" ? "destructive" : "outline"}>
          {status === "none" ? "Not applied" : status}
        </Badge>
      </div>
      {status === "none" || status === "rejected" ? (
        <Button className="mt-4" disabled={apply.isPending} onClick={() => apply.mutate()}>
          {status === "rejected" ? "Apply again" : "Apply for monetization"}
        </Button>
      ) : status === "pending" ? (
        <p className="mt-3 text-sm">Your application is waiting for an admin to review it.</p>
      ) : null}
    </section>
  );
}

const WITHDRAWAL_STATUS: Record<string, string> = {
  requested: "Requested",
  approved: "Approved, paying out",
  paid: "Paid",
  rejected: "Not approved",
};

function Withdrawals({ coinValue, minCoins, available }: { coinValue: number; minCoins: number; available: number }) {
  const queryClient = useQueryClient();
  const list = useQuery(myWithdrawalsQuery);
  const [coins, setCoins] = useState("");
  const [method, setMethod] = useState<"upi" | "bank">("upi");
  const [details, setDetails] = useState("");
  const inProgress = (list.data ?? []).some((row) => row.status === "requested" || row.status === "approved");
  const amount = Number(coins);

  const submit = useMutation({
    mutationFn: () => requestWithdrawal(amount, method, details.trim()),
    onSuccess: () => {
      toast.success("Withdrawal requested");
      setCoins("");
      setDetails("");
      void queryClient.invalidateQueries({ queryKey: ["studio"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (error) => toast.error(error.message),
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!Number.isInteger(amount) || amount < minCoins) {
      toast.error(`The minimum withdrawal is ${formatCoins(minCoins)} coins.`);
      return;
    }
    if (amount > available) {
      toast.error("That's more than your withdrawable balance.");
      return;
    }
    if (details.trim().length < 3) {
      toast.error(method === "upi" ? "Enter your UPI ID." : "Enter your bank account details.");
      return;
    }
    submit.mutate();
  }

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">Withdraw earnings</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        You can withdraw approved earnings of at least {formatCoins(minCoins)} coins
        {coinValue > 0 ? ` (${formatInr(withdrawalValuePaise(minCoins, coinValue))})` : ""}. Purchased coins can never be
        withdrawn. An admin reviews each request and pays it out.
      </p>
      {inProgress ? (
        <p className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm">You have a withdrawal in progress. You can request another once it's done.</p>
      ) : available < minCoins ? (
        <p className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm">
          Your withdrawable balance is {formatCoins(available)} coins — not enough to withdraw yet.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="wd-coins">Coins to withdraw</Label>
            <Input
              id="wd-coins"
              type="number"
              min={minCoins}
              max={available}
              value={coins}
              onChange={(event) => setCoins(event.target.value)}
            />
            {coinValue > 0 && amount > 0 ? (
              <p className="text-xs text-muted-foreground">You'll receive {formatInr(withdrawalValuePaise(amount, coinValue))}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="wd-method">Pay me by</Label>
            <Select value={method} onValueChange={(value) => setMethod(value === "bank" ? "bank" : "upi")}>
              <SelectTrigger id="wd-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upi">UPI</SelectItem>
                <SelectItem value="bank">Bank transfer</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="wd-details">{method === "upi" ? "UPI ID" : "Account name, number and IFSC"}</Label>
            <Textarea id="wd-details" rows={2} maxLength={300} value={details} onChange={(event) => setDetails(event.target.value)} />
          </div>
          <Button type="submit" disabled={submit.isPending} className="sm:col-span-2">
            Request withdrawal
          </Button>
        </form>
      )}

      {list.data && list.data.length > 0 ? (
        <ul className="mt-5 divide-y divide-border rounded-2xl border border-border text-sm">
          {list.data.map((row) => (
            <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
              <span className="min-w-0">
                <span className="block font-medium">
                  {formatCoins(row.coins)} coins · {formatInr(row.amount_paise)}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {row.payout_method === "upi" ? "UPI" : "Bank"} · {timeAgo(row.created_at)}
                  {row.admin_note ? ` · ${row.admin_note}` : ""}
                  {row.payout_reference ? ` · Ref ${row.payout_reference}` : ""}
                </span>
              </span>
              <Badge variant={row.status === "paid" ? "secondary" : row.status === "rejected" ? "destructive" : "outline"}>
                {WITHDRAWAL_STATUS[row.status] ?? row.status}
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function VideoReport() {
  const { data, isPending, error } = useQuery(videoReportQuery);
  return (
    <section className="mt-6">
      <h2 className="text-lg font-bold">Earnings by video</h2>
      {isPending ? <ListSkeleton rows={2} /> : null}
      {error ? <p className="text-sm text-destructive">{error.message}</p> : null}
      {data && data.length === 0 ? (
        <EmptyState icon={Film} title="No videos yet" text="Upload a video to see its views and earnings here." />
      ) : null}
      {data && data.length > 0 ? (
        <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
          {data.map((row) => (
            <li key={row.video_id}>
              <Link
                to="/v/$videoId"
                params={{ videoId: row.video_id }}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3 hover:bg-accent"
              >
                {row.thumbnail_url ? (
                  <img src={row.thumbnail_url} alt="" width={40} height={56} loading="lazy" className="h-14 w-10 rounded-md object-cover" />
                ) : (
                  <span className="flex h-14 w-10 items-center justify-center rounded-md bg-accent">
                    <Film className="size-4" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{row.caption || "Untitled video"}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatCount(row.views_count)} views · {formatCount(row.likes_count)} likes · {row.gifts} gifts
                  </span>
                </span>
                <span className="text-right text-sm">
                  <span className="block font-semibold">{formatCoins(row.earned)}</span>
                  {row.pending > 0 ? (
                    <span className="block text-xs text-muted-foreground">+{formatCoins(row.pending)} pending</span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
