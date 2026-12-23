import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Coins, Crown, Upload } from "lucide-react";

import { Page, PageTitle, RouteError, RouteNotFound } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { DEFAULT_BRAND } from "@/lib/brand";
import { economySettingsQuery, isActiveMember, membershipPlansQuery, myMembershipsQuery, TIER_LABEL } from "@/lib/economy";
import { formatCoins, formatInr } from "@/lib/economy-rules";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/membership")({
  loader: ({ context }) => context.queryClient.ensureQueryData(membershipPlansQuery),
  head: () => ({
    meta: [
      { title: `Creator memberships — ${DEFAULT_BRAND}` },
      { name: "description", content: "Starter, Pro and Elite creator memberships with bonus coins, extra uploads and more." },
      { property: "og:title", content: `Creator memberships — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Starter, Pro and Elite creator memberships with bonus coins, extra uploads and more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound what="page" />,
  component: MembershipPage,
});

// Payments switch on once a payment provider is connected; until then nothing can be bought.
const PAYMENTS_READY = false;

function MembershipPage() {
  const me = useMe();
  const { data: plans } = useSuspenseQuery(membershipPlansQuery);
  const history = useQuery(myMembershipsQuery);
  const settings = useQuery(economySettingsQuery);
  const active = isActiveMember(me.profile);
  const uploadLimit = settings.data?.monthlyUploadLimit ?? 0;

  return (
    <Page>
      <PageTitle title="Creator memberships" />

      {active && me.profile.membership_tier ? (
        <section className="mb-5 rounded-2xl border border-primary/40 bg-accent p-4">
          <p className="flex items-center gap-2 font-semibold">
            <Crown className="size-5 text-primary" /> You're a {TIER_LABEL[me.profile.membership_tier]} member
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Active until {new Date(me.profile.membership_until ?? "").toLocaleDateString("en-IN", { dateStyle: "medium" })}. Buying
            the same plan again adds more time.
          </p>
        </section>
      ) : null}

      {!PAYMENTS_READY ? (
        <p role="status" className="mb-4 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
          Payments are not set up yet, so memberships can't be bought right now.
        </p>
      ) : null}

      <div className="grid gap-4">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className={cn(
              "rounded-3xl border border-border bg-card p-5",
              plan.tier === "pro" && "border-primary/60 shadow-glow",
            )}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-bold">{plan.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {formatInr(plan.price_paise)} for {plan.duration_days} days
                </p>
              </div>
              {plan.tier === "pro" ? (
                <span className="rounded-full bg-brand-gradient px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                  Popular
                </span>
              ) : null}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-accent p-3">
                <dt className="flex items-center gap-1 text-muted-foreground">
                  <Coins className="size-4" /> Bonus coins
                </dt>
                <dd className="font-semibold">{formatCoins(plan.bonus_coins)}</dd>
              </div>
              <div className="rounded-2xl bg-accent p-3">
                <dt className="flex items-center gap-1 text-muted-foreground">
                  <Upload className="size-4" /> Extra uploads
                </dt>
                <dd className="font-semibold">+{plan.extra_uploads} a month</dd>
              </div>
            </dl>
            <ul className="mt-4 space-y-1.5 text-sm">
              {plan.benefits.map((benefit) => (
                <li key={benefit} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" /> {benefit}
                  {/AI|scheduling|themes|customization|support|promotional|tools|early feature/i.test(benefit) ? (
                    <span className="text-xs text-muted-foreground">(coming later)</span>
                  ) : null}
                </li>
              ))}
            </ul>
            <Button className="mt-5 w-full bg-brand-gradient" disabled={!PAYMENTS_READY}>
              Get {plan.name} · {formatInr(plan.price_paise)}
            </Button>
          </article>
        ))}
      </div>

      <p className="mt-5 text-xs text-muted-foreground">
        The 2X distribution boost makes your videos eligible to rank higher in For You; it doesn't guarantee more views.
        {uploadLimit > 0
          ? ` Everyone can upload ${uploadLimit} videos a month; members get the extra uploads on top.`
          : " Uploads are currently unlimited for everyone."}{" "}
        Memberships don't renew automatically and are separate from calling packages.
      </p>

      {history.data && history.data.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-lg font-bold">Your memberships</h2>
          <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-card text-sm">
            {history.data.map((row) => (
              <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-3">
                <span className="truncate font-medium">{row.plan?.name ?? TIER_LABEL[row.tier]}</span>
                <span className="text-muted-foreground">
                  {row.status === "cancelled"
                    ? "Cancelled"
                    : `${new Date(row.starts_at).toLocaleDateString("en-IN")} – ${new Date(row.ends_at).toLocaleDateString("en-IN")}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Page>
  );
}
