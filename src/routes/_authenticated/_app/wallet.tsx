import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, Coins, Crown, Gift, Receipt, Sparkles } from "lucide-react";
import { useState } from "react";

import { EmptyState, ListSkeleton, Page, PageTitle, RouteError, RouteNotFound } from "@/components/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserAvatar } from "@/components/user-avatar";
import { useMe } from "@/hooks/use-me";
import { DEFAULT_BRAND } from "@/lib/brand";
import {
  coinPackagesQuery,
  myGiftsQuery,
  myPaymentsQuery,
  walletHistoryQuery,
  walletQuery,
  type Payment,
} from "@/lib/economy";
import { formatCoins, formatInr } from "@/lib/economy-rules";
import { timeAgo } from "@/lib/rules";
import { cn } from "@/lib/utils";

type Tab = "activity" | "purchases" | "gifts";

export const Route = createFileRoute("/_authenticated/_app/wallet")({
  validateSearch: (search: Record<string, unknown>): { tab?: Exclude<Tab, "activity"> } => {
    const tab = search["tab"];
    return tab === "purchases" || tab === "gifts" ? { tab } : {};
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(walletQuery),
      context.queryClient.ensureQueryData(coinPackagesQuery),
    ]),
  head: () => ({
    meta: [
      { title: `Wallet — ${DEFAULT_BRAND}` },
      { name: "description", content: "Your coin balance, coin packs, purchases and gift history." },
      { property: "og:title", content: `Wallet — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Your coin balance, coin packs, purchases and gift history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound what="page" />,
  component: WalletPage,
});

// Payments switch on once a payment provider is connected; until then nothing can be bought.
const PAYMENTS_READY = false;

function WalletPage() {
  const { data: wallet } = useSuspenseQuery(walletQuery);
  const { data: packages } = useSuspenseQuery(coinPackagesQuery);
  const { tab } = Route.useSearch();
  const current: Tab = tab ?? "activity";
  const total = wallet.coins + wallet.bonus_coins;

  return (
    <Page>
      <PageTitle title="Wallet" />

      <section className="overflow-hidden rounded-3xl bg-brand-gradient p-5 text-primary-foreground shadow-glow">
        <p className="text-sm opacity-90">Coin balance</p>
        <p className="mt-1 flex items-center gap-2 font-display text-4xl font-bold">
          <Coins className="size-8" /> {formatCoins(total)}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-background/20 p-3">
            <dt className="opacity-90">Purchased</dt>
            <dd className="font-semibold">{formatCoins(wallet.coins)}</dd>
          </div>
          <div className="rounded-2xl bg-background/20 p-3">
            <dt className="opacity-90">Bonus</dt>
            <dd className="font-semibold">{formatCoins(wallet.bonus_coins)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs opacity-90">Bonus coins are spent first. Coins are for gifts and, soon, calls; they can't be cashed out.</p>
      </section>

      <Link
        to="/membership"
        className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent"
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-accent text-primary">
          <Crown className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block font-semibold">Creator memberships</span>
          <span className="block truncate text-sm text-muted-foreground">Starter, Pro and Elite — 2,000 bonus coins and more</span>
        </span>
        <ArrowUpRight className="size-4 text-muted-foreground" />
      </Link>

      <section className="mt-6">
        <h2 className="text-lg font-bold">Buy coins</h2>
        {!PAYMENTS_READY ? (
          <p role="status" className="mt-2 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
            Payments are not set up yet, so coin packs can't be bought right now.
          </p>
        ) : null}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {packages.map((pack) => (
            <div key={pack.id} className="flex flex-col rounded-2xl border border-border bg-card p-4">
              <p className="text-sm font-semibold text-muted-foreground">{pack.name}</p>
              <p className="mt-1 flex items-center gap-1.5 font-display text-2xl font-bold">
                <Coins className="size-5 text-primary" /> {formatCoins(pack.coins)}
              </p>
              {pack.bonus_coins > 0 ? (
                <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-success">
                  <Sparkles className="size-3" /> +{formatCoins(pack.bonus_coins)} bonus
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-muted-foreground">No bonus</p>
              )}
              <Button className="mt-3" variant="secondary" disabled={!PAYMENTS_READY}>
                {formatInr(pack.price_paise)}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <nav aria-label="Wallet history" className="mt-8 flex gap-1">
        {(
          [
            { id: "activity", label: "Activity" },
            { id: "purchases", label: "Purchases" },
            { id: "gifts", label: "Gifts" },
          ] as const
        ).map((item) => (
          <Link
            key={item.id}
            to="/wallet"
            search={item.id === "activity" ? {} : { tab: item.id }}
            aria-current={item.id === current ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground",
              item.id === current && "bg-accent text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-4">
        {current === "activity" ? <Activity /> : null}
        {current === "purchases" ? <Purchases /> : null}
        {current === "gifts" ? <Gifts /> : null}
      </div>
    </Page>
  );
}

function Activity() {
  const { data, isPending, error } = useQuery(walletHistoryQuery("spending"));
  if (isPending) return <ListSkeleton rows={3} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  if (data.length === 0)
    return <EmptyState icon={Coins} title="No coin activity yet" text="Coins you get and spend will be listed here." />;
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
      {data.map((row) => (
        <li key={row.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-full",
              row.amount > 0 ? "bg-success/15 text-success" : "bg-accent text-muted-foreground",
            )}
          >
            {row.amount > 0 ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{row.description || row.kind}</span>
            <span className="block text-xs text-muted-foreground">
              {row.bucket === "bonus_coins" ? "Bonus coins" : "Coins"} · {timeAgo(row.created_at)}
            </span>
          </span>
          <span className={cn("text-sm font-semibold", row.amount > 0 ? "text-success" : "text-foreground")}>
            {row.amount > 0 ? "+" : ""}
            {formatCoins(row.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
}

const PAYMENT_STATUS: Record<string, string> = {
  created: "Not completed",
  paid: "Paid",
  failed: "Failed",
  refund_pending: "Refund in progress",
  refunded: "Refunded",
};

function Purchases() {
  const { data, isPending, error } = useQuery(myPaymentsQuery);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  if (isPending) return <ListSkeleton rows={3} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  if (data.length === 0)
    return <EmptyState icon={Receipt} title="No purchases yet" text="Coin packs and memberships you buy appear here with receipts." />;
  return (
    <>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {data.map((payment) => (
          <li key={payment.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{payment.item_name}</span>
              <span className="block text-xs text-muted-foreground">
                {formatInr(payment.amount_paise)} · {timeAgo(payment.created_at)}
                {payment.failure_reason ? ` · ${payment.failure_reason}` : ""}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <Badge variant={payment.status === "paid" ? "secondary" : payment.status === "failed" ? "destructive" : "outline"}>
                {PAYMENT_STATUS[payment.status] ?? payment.status}
              </Badge>
              {payment.status === "paid" || payment.status === "refunded" ? (
                <Button size="sm" variant="ghost" onClick={() => setReceipt(payment)}>
                  Receipt
                </Button>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      <ReceiptDialog payment={receipt} onClose={() => setReceipt(null)} />
    </>
  );
}

function ReceiptDialog({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  const me = useMe();
  return (
    <Dialog open={!!payment} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Receipt #{payment?.receipt_number}</DialogTitle>
          <DialogDescription>Keep this for your records.</DialogDescription>
        </DialogHeader>
        {payment ? (
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Item</dt>
            <dd className="text-right font-medium">{payment.item_name}</dd>
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="text-right font-medium">{formatInr(payment.amount_paise)}</dd>
            {payment.coins > 0 ? (
              <>
                <dt className="text-muted-foreground">Coins</dt>
                <dd className="text-right">{formatCoins(payment.coins)}</dd>
              </>
            ) : null}
            {payment.bonus_coins > 0 ? (
              <>
                <dt className="text-muted-foreground">Bonus coins</dt>
                <dd className="text-right">{formatCoins(payment.bonus_coins)}</dd>
              </>
            ) : null}
            <dt className="text-muted-foreground">Paid on</dt>
            <dd className="text-right">{payment.paid_at ? new Date(payment.paid_at).toLocaleString("en-IN") : "—"}</dd>
            <dt className="text-muted-foreground">Payment ID</dt>
            <dd className="truncate text-right">{payment.provider_payment_id ?? "—"}</dd>
            <dt className="text-muted-foreground">Billed to</dt>
            <dd className="truncate text-right">{me.email ?? `@${me.profile.username ?? ""}`}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="text-right">{PAYMENT_STATUS[payment.status] ?? payment.status}</dd>
          </dl>
        ) : null}
        <Button variant="secondary" onClick={() => window.print()}>
          Print
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function Gifts() {
  const me = useMe();
  const { data, isPending, error } = useQuery(myGiftsQuery);
  if (isPending) return <ListSkeleton rows={3} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  if (data.length === 0)
    return <EmptyState icon={Gift} title="No gifts yet" text="Gifts you send to creators, and gifts you receive, show up here." />;
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
      {data.map((row) => {
        const sent = row.sender_id === me.id;
        const other = sent ? row.creator : row.sender;
        return (
          <li key={row.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
            {other ? <UserAvatar person={other} className="size-9" /> : <span className="size-9" />}
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                {sent ? "To" : "From"} {other?.display_name || `@${other?.username ?? "member"}`}
              </span>
              <span className="block text-xs text-muted-foreground">
                {row.gift_emoji} {row.gift_name} · {timeAgo(row.created_at)}
              </span>
            </span>
            <span className="text-sm font-semibold">
              {sent ? `−${formatCoins(row.coins)}` : `+${formatCoins(row.creator_earning)} earned`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
