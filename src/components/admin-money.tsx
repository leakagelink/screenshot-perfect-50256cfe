import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, Coins, Crown, Gift as GiftIcon, IndianRupee, Plus, Wallet, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { EmptyState, ListSkeleton } from "@/components/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import { adminActions } from "@/lib/api";
import {
  adminCatalogQuery,
  adminFinanceQuery,
  adminMonetizationQuery,
  adminPaymentsQuery,
  adminPendingEarningsQuery,
  adminWithdrawalsQuery,
  economyAdmin,
  economySettingsQuery,
  findMemberByUsername,
  type CoinPackage,
  type Gift,
  type MembershipPlan,
  type WithdrawalWithCreator,
} from "@/lib/economy";
import { formatCoins, formatInr } from "@/lib/economy-rules";
import { timeAgo } from "@/lib/rules";
import { cn } from "@/lib/utils";

export type MoneySection = "overview" | "earnings" | "withdrawals" | "payments" | "catalog" | "rates" | "support";
export const MONEY_SECTIONS: { id: MoneySection; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "earnings", label: "Earnings" },
  { id: "withdrawals", label: "Withdrawals" },
  { id: "payments", label: "Payments" },
  { id: "catalog", label: "Packs, plans & gifts" },
  { id: "rates", label: "Rates" },
  { id: "support", label: "Member support" },
];

function useMoneyAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () => {
      toast.success("Done");
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["catalog"] });
      void queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (error) => toast.error(error.message),
  });
}

function Panel({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {text ? <p className="mt-1 text-sm text-muted-foreground">{text}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function MoneyTab({ section }: { section: MoneySection }) {
  return (
    <div>
      <nav aria-label="Money sections" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4">
        {MONEY_SECTIONS.map((item) => (
          <Link
            key={item.id}
            to="/admin"
            search={item.id === "overview" ? { tab: "money" } : { tab: "money", section: item.id }}
            aria-current={item.id === section ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground",
              item.id === section && "border-primary text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-5 space-y-4">
        {section === "overview" ? <FinanceOverview /> : null}
        {section === "earnings" ? (
          <>
            <MonetizationQueue />
            <PendingEarnings />
          </>
        ) : null}
        {section === "withdrawals" ? <WithdrawalQueue /> : null}
        {section === "payments" ? <PaymentsList /> : null}
        {section === "catalog" ? <Catalog /> : null}
        {section === "rates" ? <Rates /> : null}
        {section === "support" ? <MemberSupport /> : null}
      </div>
    </div>
  );
}

function FinanceOverview() {
  const { data, isPending, error } = useQuery(adminFinanceQuery);
  const action = useMoneyAction();
  if (isPending) return <ListSkeleton rows={3} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  const cards = [
    { label: "Total revenue", value: formatInr(data.revenue_paise), icon: IndianRupee },
    { label: "Coin recharge revenue", value: formatInr(data.recharge_revenue_paise), icon: Coins },
    { label: "Membership revenue", value: formatInr(data.membership_revenue_paise), icon: Crown },
    { label: "Calling revenue", value: "Coming in Phase 3", icon: IndianRupee },
    { label: "Refunded", value: formatInr(data.refunded_paise), icon: IndianRupee },
    { label: "Failed payments", value: formatCoins(data.failed_payments), icon: X },
    { label: "Active members", value: formatCoins(data.active_members), icon: Crown },
    { label: "Pending withdrawals", value: `${data.pending_withdrawals} · ${formatInr(data.pending_withdrawals_paise)}`, icon: Wallet },
    { label: "Paid out to creators", value: formatInr(data.paid_out_paise), icon: Wallet },
    { label: "Earnings awaiting approval", value: `${formatCoins(data.pending_earnings)} coins`, icon: Coins },
    { label: "Gifts sent", value: `${formatCoins(data.gifts_sent)} · ${formatCoins(data.gift_coins_spent)} coins`, icon: GiftIcon },
    { label: "Monetization applications", value: formatCoins(data.monetization_applications), icon: Check },
  ];
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-border bg-card p-4">
            <card.icon className="size-5 text-primary" />
            <dd className="mt-3 font-display text-xl font-bold">{card.value}</dd>
            <dt className="mt-1 text-sm text-muted-foreground">{card.label}</dt>
          </div>
        ))}
      </dl>
      <Panel
        title="Video earnings"
        text="Worked out automatically every night for the previous day. Run it now to catch up on the last 7 days; days already worked out are skipped."
      >
        <Button
          disabled={action.isPending}
          onClick={() =>
            action.mutate(async () => {
              const created = await economyAdmin.calculateVideoEarnings(7);
              toast.message(created === 1 ? "1 new earning added" : `${created} new earnings added`);
            })
          }
        >
          Work out video earnings now
        </Button>
      </Panel>
    </>
  );
}

function MonetizationQueue() {
  const { data, isPending, error } = useQuery(adminMonetizationQuery);
  const action = useMoneyAction();
  return (
    <Panel title="Monetization applications" text="Approved creators start earning from qualified video views.">
      {isPending ? <ListSkeleton rows={1} /> : null}
      {error ? <p className="text-sm text-destructive">{error.message}</p> : null}
      {data && data.length === 0 ? <p className="text-sm text-muted-foreground">No applications waiting.</p> : null}
      <ul className="divide-y divide-border">
        {(data ?? []).map((person) => (
          <li key={person.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2">
            <UserAvatar person={person} className="size-9" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{person.display_name || person.username}</span>
              <span className="block truncate text-xs text-muted-foreground">
                @{person.username} · {formatCoins(person.followers_count)} followers
              </span>
            </span>
            <span className="flex gap-1">
              <Button size="sm" disabled={action.isPending} onClick={() => action.mutate(() => economyAdmin.reviewMonetization(person.id, true))}>
                Approve
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={action.isPending}
                onClick={() => action.mutate(() => economyAdmin.reviewMonetization(person.id, false))}
              >
                Reject
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function PendingEarnings() {
  const { data, isPending, error } = useQuery(adminPendingEarningsQuery);
  const action = useMoneyAction();
  return (
    <Panel
      title="Earnings awaiting approval"
      text="Check for fake views or suspicious gifting before approving. Approved earnings become withdrawable; rejected ones are removed."
    >
      {isPending ? <ListSkeleton rows={1} /> : null}
      {error ? <p className="text-sm text-destructive">{error.message}</p> : null}
      {data && data.length === 0 ? <p className="text-sm text-muted-foreground">Nothing waiting.</p> : null}
      <ul className="divide-y divide-border">
        {(data ?? []).map((row) => (
          <li key={row.creator_id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
            <UserAvatar person={row} className="size-9" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                {row.display_name || row.username} · {formatCoins(row.pending)} coins
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {row.items} items · videos {formatCoins(row.video)} · gifts {formatCoins(row.gift)} · since {timeAgo(row.oldest)}
              </span>
            </span>
            <span className="col-span-2 flex gap-1 sm:col-span-1">
              <Button
                size="sm"
                disabled={action.isPending}
                onClick={() => action.mutate(() => economyAdmin.reviewEarnings(row.creator_id, true, ""))}
              >
                Approve all
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={action.isPending}
                onClick={() => action.mutate(() => economyAdmin.reviewEarnings(row.creator_id, false, "Invalid or suspicious activity"))}
              >
                Reject all
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const WD_LABEL: Record<string, string> = { requested: "Requested", approved: "Approved", paid: "Paid", rejected: "Rejected" };

function WithdrawalQueue() {
  const { data, isPending, error } = useQuery(adminWithdrawalsQuery);
  if (isPending) return <ListSkeleton rows={2} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  if (data.length === 0) return <EmptyState icon={Wallet} title="No withdrawal requests" text="Creator withdrawal requests appear here." />;
  return (
    <Panel
      title="Withdrawals"
      text="Approve a request, send the money yourself by UPI or bank transfer, then mark it paid with the transfer reference. Rejecting returns the coins to the creator."
    >
      <ul className="divide-y divide-border">
        {data.map((row) => (
          <WithdrawalRow key={row.id} row={row} />
        ))}
      </ul>
    </Panel>
  );
}

function WithdrawalRow({ row }: { row: WithdrawalWithCreator }) {
  const action = useMoneyAction();
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const open = row.status === "requested" || row.status === "approved";
  return (
    <li className="space-y-2 py-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {row.creator?.display_name || `@${row.creator?.username ?? "creator"}`} · {formatInr(row.amount_paise)} ({formatCoins(row.coins)}{" "}
            coins)
          </p>
          <p className="text-xs break-words text-muted-foreground">
            {row.payout_method === "upi" ? "UPI" : "Bank"}: {row.payout_details} · {timeAgo(row.created_at)}
            {row.payout_reference ? ` · Ref ${row.payout_reference}` : ""}
            {row.admin_note ? ` · ${row.admin_note}` : ""}
          </p>
        </div>
        <Badge variant={row.status === "paid" ? "secondary" : row.status === "rejected" ? "destructive" : "outline"}>
          {WD_LABEL[row.status] ?? row.status}
        </Badge>
      </div>
      {open ? (
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <Input placeholder="Note to creator (optional)" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
          {row.status === "approved" ? (
            <Input placeholder="Transfer reference" value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} />
          ) : (
            <span />
          )}
          <span className="flex gap-1">
            {row.status === "requested" ? (
              <Button size="sm" disabled={action.isPending} onClick={() => action.mutate(() => economyAdmin.processWithdrawal(row.id, "approve", note, ""))}>
                Approve
              </Button>
            ) : (
              <Button size="sm" disabled={action.isPending || !reference.trim()} onClick={() => action.mutate(() => economyAdmin.processWithdrawal(row.id, "paid", note, reference.trim()))}>
                Mark paid
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={action.isPending}
              onClick={() => action.mutate(() => economyAdmin.processWithdrawal(row.id, "reject", note, ""))}
            >
              Reject
            </Button>
          </span>
        </div>
      ) : null}
    </li>
  );
}

const PAY_LABEL: Record<string, string> = {
  created: "Not completed",
  paid: "Paid",
  failed: "Failed",
  refund_pending: "Refund in progress",
  refunded: "Refunded",
};

function PaymentsList() {
  const { data, isPending, error } = useQuery(adminPaymentsQuery);
  if (isPending) return <ListSkeleton rows={2} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  return (
    <Panel
      title="Payments"
      text="Every coin pack and membership purchase, with its status. Payments and refunds switch on once a payment provider is connected."
    >
      {data.length === 0 ? <p className="text-sm text-muted-foreground">No payments yet.</p> : null}
      <ul className="divide-y divide-border">
        {data.map((row) => (
          <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                #{row.receipt_number} · {row.item_name} · {formatInr(row.amount_paise)}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                @{row.user?.username ?? "member"} · {timeAgo(row.created_at)}
                {row.failure_reason ? ` · ${row.failure_reason}` : ""}
              </span>
            </span>
            <Badge variant={row.status === "paid" ? "secondary" : row.status === "failed" ? "destructive" : "outline"}>
              {PAY_LABEL[row.status] ?? row.status}
            </Badge>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function toPaise(value: string): number {
  return Math.round(Number(value) * 100);
}

function Catalog() {
  const { data, isPending, error } = useQuery(adminCatalogQuery);
  if (isPending) return <ListSkeleton rows={3} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  return (
    <>
      <Panel title="Coin packs" text="Prices are editable drafts in rupees. Confirm them before connecting payments. Turning a pack off hides it from the wallet.">
        <div className="space-y-3">
          {data.packages.map((pack) => (
            <PackageForm key={`${pack.id}-${pack.price_paise}-${pack.is_active}`} pack={pack} />
          ))}
          <PackageForm pack={null} />
        </div>
      </Panel>
      <Panel title="Membership plans" text="Prices are editable drafts. Benefits: one per line. Changes apply to new purchases; tools marked coming later are not available yet.">
        <div className="space-y-4">
          {data.plans.map((plan) => (
            <PlanForm key={`${plan.id}-${plan.price_paise}-${plan.is_active}`} plan={plan} />
          ))}
        </div>
      </Panel>
      <Panel title="Gifts" text="The creator earns the gift revenue share (set under Rates) of each gift's price.">
        <div className="space-y-3">
          {data.gifts.map((gift) => (
            <GiftForm key={`${gift.id}-${gift.coin_price}-${gift.is_active}`} gift={gift} />
          ))}
          <GiftForm gift={null} />
        </div>
      </Panel>
    </>
  );
}

function PackageForm({ pack }: { pack: CoinPackage | null }) {
  const action = useMoneyAction();
  const [name, setName] = useState(pack?.name ?? "");
  const [coins, setCoins] = useState(String(pack?.coins ?? ""));
  const [bonus, setBonus] = useState(String(pack?.bonus_coins ?? 0));
  const [price, setPrice] = useState(pack ? String(pack.price_paise / 100) : "");
  const [active, setActive] = useState(pack?.is_active ?? true);
  function submit(event: FormEvent) {
    event.preventDefault();
    const values = { name: name.trim(), coins: Number(coins), bonus_coins: Number(bonus), price_paise: toPaise(price) };
    if (!values.name || !Number.isInteger(values.coins) || values.coins <= 0 || !Number.isInteger(values.bonus_coins) || values.bonus_coins < 0) {
      toast.error("Enter a name, whole coin amounts and a price.");
      return;
    }
    if (!(values.price_paise >= 100)) {
      toast.error("The price must be at least ₹1.");
      return;
    }
    action.mutate(() =>
      economyAdmin.savePackage({ ...values, is_active: active, sort_order: pack?.sort_order ?? 99, ...(pack ? { id: pack.id } : {}) }),
    );
  }
  return (
    <form onSubmit={submit} className="grid grid-cols-2 items-end gap-2 rounded-xl border border-border p-3 sm:grid-cols-[1.2fr_1fr_1fr_1fr_auto_auto]">
      <Field label="Name" value={name} onChange={setName} />
      <Field label="Coins" value={coins} onChange={setCoins} type="number" />
      <Field label="Bonus" value={bonus} onChange={setBonus} type="number" />
      <Field label="Price ₹" value={price} onChange={setPrice} type="number" step="0.01" />
      <label className="flex items-center gap-2 pb-2 text-sm">
        <Switch checked={active} onCheckedChange={setActive} aria-label="Pack on sale" /> On sale
      </label>
      <Button type="submit" size="sm" disabled={action.isPending}>
        {pack ? "Save" : <><Plus /> Add</>}
      </Button>
    </form>
  );
}

function PlanForm({ plan }: { plan: MembershipPlan }) {
  const action = useMoneyAction();
  const [name, setName] = useState(plan.name);
  const [price, setPrice] = useState(String(plan.price_paise / 100));
  const [days, setDays] = useState(String(plan.duration_days));
  const [uploads, setUploads] = useState(String(plan.extra_uploads));
  const [bonus, setBonus] = useState(String(plan.bonus_coins));
  const [benefits, setBenefits] = useState(plan.benefits.join("\n"));
  const [active, setActive] = useState(plan.is_active);
  function submit(event: FormEvent) {
    event.preventDefault();
    const values = {
      name: name.trim(),
      price_paise: toPaise(price),
      duration_days: Number(days),
      extra_uploads: Number(uploads),
      bonus_coins: Number(bonus),
      benefits: benefits.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 20),
      is_active: active,
    };
    if (!values.name || !(values.price_paise >= 100) || !Number.isInteger(values.duration_days) || values.duration_days < 1 || values.duration_days > 366) {
      toast.error("Enter a name, a price of at least ₹1 and 1–366 days.");
      return;
    }
    if (!Number.isInteger(values.extra_uploads) || values.extra_uploads < 0 || !Number.isInteger(values.bonus_coins) || values.bonus_coins < 0) {
      toast.error("Uploads and bonus coins must be whole numbers.");
      return;
    }
    action.mutate(() => economyAdmin.savePlan(plan.id, values));
  }
  return (
    <form onSubmit={submit} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-5">
      <Field label="Name" value={name} onChange={setName} />
      <Field label="Price ₹" value={price} onChange={setPrice} type="number" step="0.01" />
      <Field label="Days" value={days} onChange={setDays} type="number" />
      <Field label="Extra uploads" value={uploads} onChange={setUploads} type="number" />
      <Field label="Bonus coins" value={bonus} onChange={setBonus} type="number" />
      <div className="space-y-1 sm:col-span-5">
        <Label htmlFor={`benefits-${plan.id}`} className="text-xs">
          Benefits
        </Label>
        <Textarea id={`benefits-${plan.id}`} rows={4} value={benefits} onChange={(e) => setBenefits(e.target.value)} />
      </div>
      <div className="flex items-center justify-between gap-3 sm:col-span-5">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={active} onCheckedChange={setActive} aria-label="Plan on sale" /> On sale
        </label>
        <Button type="submit" size="sm" disabled={action.isPending}>
          Save {plan.tier} plan
        </Button>
      </div>
    </form>
  );
}

function GiftForm({ gift }: { gift: Gift | null }) {
  const action = useMoneyAction();
  const [emoji, setEmoji] = useState(gift?.emoji ?? "");
  const [name, setName] = useState(gift?.name ?? "");
  const [price, setPrice] = useState(String(gift?.coin_price ?? ""));
  const [category, setCategory] = useState<Gift["category"]>(gift?.category ?? "basic");
  const [animated, setAnimated] = useState(gift?.is_animated ?? false);
  const [active, setActive] = useState(gift?.is_active ?? true);
  function submit(event: FormEvent) {
    event.preventDefault();
    const coinPrice = Number(price);
    if (!emoji.trim() || !name.trim() || !Number.isInteger(coinPrice) || coinPrice <= 0) {
      toast.error("Enter an emoji, a name and a whole coin price.");
      return;
    }
    action.mutate(() =>
      economyAdmin.saveGift({
        emoji: emoji.trim(),
        name: name.trim(),
        coin_price: coinPrice,
        category,
        is_animated: animated,
        is_active: active,
        sort_order: gift?.sort_order ?? 99,
        ...(gift ? { id: gift.id } : {}),
      }),
    );
  }
  return (
    <form onSubmit={submit} className="grid grid-cols-2 items-end gap-2 rounded-xl border border-border p-3 sm:grid-cols-[4rem_1.2fr_1fr_1fr_auto_auto_auto]">
      <Field label="Emoji" value={emoji} onChange={setEmoji} />
      <Field label="Name" value={name} onChange={setName} />
      <Field label="Coins" value={price} onChange={setPrice} type="number" />
      <div className="space-y-1">
        <Label className="text-xs">Type</Label>
        <Select value={category} onValueChange={(value) => setCategory(value === "premium" || value === "occasion" ? value : "basic")}>
          <SelectTrigger aria-label="Gift type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="basic">Basic</SelectItem>
            <SelectItem value="premium">Premium</SelectItem>
            <SelectItem value="occasion">Special occasion</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <label className="flex items-center gap-2 pb-2 text-sm">
        <Switch checked={animated} onCheckedChange={setAnimated} aria-label="Animated gift" /> Animated
      </label>
      <label className="flex items-center gap-2 pb-2 text-sm">
        <Switch checked={active} onCheckedChange={setActive} aria-label="Gift available" /> On
      </label>
      <Button type="submit" size="sm" disabled={action.isPending}>
        {gift ? "Save" : <><Plus /> Add</>}
      </Button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  step?: string;
}) {
  return (
    <label className="space-y-1">
      <span className="text-xs font-medium">{label}</span>
      <Input type={type} value={value} {...(step ? { step } : {})} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Rates() {
  const { data } = useQuery(economySettingsQuery);
  if (!data) return <ListSkeleton rows={2} />;
  return <RatesForm key={JSON.stringify(data)} initial={data} />;
}

function RatesForm({
  initial,
}: {
  initial: { giftSharePct: number; coinValuePaise: number; minWithdrawalCoins: number; videoCoinsPer1000: number; monthlyUploadLimit: number };
}) {
  const action = useMoneyAction();
  const rows = [
    {
      setting: "gift_creator_share_pct",
      label: "Gift revenue share for creators (%)",
      hint: "Share of each gift's coin price the creator earns.",
      value: String(initial.giftSharePct),
      parse: (v: string) => Number(v),
    },
    {
      setting: "earning_coin_value_paise",
      label: "Payout value of 1 earned coin (₹)",
      hint: "What a creator receives per earned coin when withdrawing.",
      value: String(initial.coinValuePaise / 100),
      parse: (v: string) => toPaise(v),
    },
    {
      setting: "min_withdrawal_coins",
      label: "Minimum withdrawal (earned coins)",
      hint: "Smallest amount a creator can withdraw.",
      value: String(initial.minWithdrawalCoins),
      parse: (v: string) => Number(v),
    },
    {
      setting: "video_coins_per_1000_views",
      label: "Video earnings (coins per 1,000 qualified views)",
      hint: "Only for creators approved for monetization. 0 turns video earnings off.",
      value: String(initial.videoCoinsPer1000),
      parse: (v: string) => Number(v),
    },
    {
      setting: "monthly_upload_limit",
      label: "Monthly upload limit (videos)",
      hint: "0 means unlimited. Members get their plan's extra uploads on top.",
      value: String(initial.monthlyUploadLimit),
      parse: (v: string) => Number(v),
    },
  ];
  return (
    <Panel title="Rates and limits" text="The gift creator share is confirmed at 50%. Other values are editable drafts; confirm them before paying creators. Changes apply from now on, not to past earnings.">
      <div className="space-y-4">
        {rows.map((row) => (
          <RateRow
            key={row.setting}
            label={row.label}
            hint={row.hint}
            value={row.value}
            parse={row.parse}
            pending={action.isPending}
            onSave={(value) => action.mutate(() => adminActions.setSetting(row.setting, value))}
          />
        ))}
      </div>
    </Panel>
  );
}

function RateRow({
  label,
  hint,
  value,
  parse,
  pending,
  onSave,
}: {
  label: string;
  hint: string;
  value: string;
  parse: (value: string) => number;
  pending: boolean;
  onSave: (value: number) => void;
}) {
  const [text, setText] = useState(value);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const number = parse(text);
        if (!Number.isFinite(number) || text.trim() === "") {
          toast.error("Enter a number.");
          return;
        }
        onSave(number);
      }}
      className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-end gap-2"
    >
      <label className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </label>
      <Input type="number" step="any" aria-label={label} value={text} onChange={(event) => setText(event.target.value)} />
      <Button type="submit" size="sm" disabled={pending}>
        Save
      </Button>
    </form>
  );
}

function MemberSupport() {
  const catalog = useQuery(adminCatalogQuery);
  const action = useMoneyAction();
  const [username, setUsername] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [planId, setPlanId] = useState("");
  const [planNote, setPlanNote] = useState("");

  return (
    <>
      <Panel
        title="Adjust coins"
        text="Add coins (positive) or take them back (negative), for example to fix a failed purchase. Every change is recorded with your reason."
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const value = Number(amount);
            if (!Number.isInteger(value) || value === 0) {
              toast.error("Enter a whole number of coins.");
              return;
            }
            action.mutate(async () => {
              const member = await findMemberByUsername(username);
              await economyAdmin.adjustCoins(member.id, value, reason);
            });
          }}
          className="grid gap-2 sm:grid-cols-[1fr_8rem_1.5fr_auto] sm:items-end"
        >
          <Field label="Username" value={username} onChange={setUsername} />
          <Field label="Coins" value={amount} onChange={setAmount} type="number" />
          <Field label="Reason" value={reason} onChange={setReason} />
          <Button type="submit" disabled={action.isPending}>
            Apply
          </Button>
        </form>
      </Panel>
      <Panel title="Grant a membership" text="Gives the plan for its normal length, including its bonus coins, without a payment.">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!planId) {
              toast.error("Choose a plan.");
              return;
            }
            action.mutate(async () => {
              const member = await findMemberByUsername(username);
              await economyAdmin.grantMembership(member.id, planId, planNote);
            });
          }}
          className="grid gap-2 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end"
        >
          <Field label="Username" value={username} onChange={setUsername} />
          <div className="space-y-1">
            <Label className="text-xs">Plan</Label>
            <Select value={planId} onValueChange={setPlanId}>
              <SelectTrigger aria-label="Plan">
                <SelectValue placeholder="Choose" />
              </SelectTrigger>
              <SelectContent>
                {(catalog.data?.plans ?? []).map((plan) => (
                  <SelectItem key={plan.id} value={plan.id}>
                    {plan.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Field label="Note" value={planNote} onChange={setPlanNote} />
          <Button type="submit" disabled={action.isPending}>
            Grant
          </Button>
        </form>
      </Panel>
    </>
  );
}
