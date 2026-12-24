import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { BadgeCheck, Check, Eye, Flag, Search, StickyNote, UserPlus, Users, Video, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { MONEY_SECTIONS, MoneyTab, type MoneySection } from "@/components/admin-money";
import { CollabsAdminTab, GrowthTab, SettingsPreview } from "@/components/admin-preview";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState, ListSkeleton, RouteError } from "@/components/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { useMe } from "@/hooks/use-me";
import {
  adminActions,
  adminContentQuery,
  adminReportsQuery,
  adminStatsQuery,
  adminUsersQuery,
  isAdmin,
  isStaff,
  meQuery,
  settingsQuery,
  type Profile,
} from "@/lib/api";
import { CallsTab } from "@/components/admin-calls";
import { DEFAULT_BRAND } from "@/lib/brand";
import { formatCount, timeAgo } from "@/lib/rules";
import { cn } from "@/lib/utils";

type Tab = "overview" | "users" | "content" | "reports" | "money" | "calls" | "growth" | "collabs" | "settings";
const ADMIN_ONLY: Tab[] = ["users", "money", "calls", "growth", "collabs", "settings"];
const PLAIN_TABS = ["users", "content", "reports", "calls", "growth", "collabs", "settings"] as const;
const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "content", label: "Content" },
  { id: "reports", label: "Reports" },
  { id: "money", label: "Money" },
  { id: "calls", label: "Calls" },
  { id: "growth", label: "Growth" },
  { id: "collabs", label: "Collabs" },
  { id: "settings", label: "Settings" },
];

// The page is hidden from non-staff here; every admin read and action is checked again in the database.
export const Route = createFileRoute("/_authenticated/_app/admin")({
  validateSearch: (search: Record<string, unknown>): { tab?: Exclude<Tab, "overview">; section?: MoneySection } => {
    const tab = search["tab"];
    const section = MONEY_SECTIONS.find((item) => item.id === search["section"] && item.id !== "overview")?.id;
    if (tab === "money") return section ? { tab, section } : { tab };
    const plain = PLAIN_TABS.find((item) => item === tab);
    return plain ? { tab: plain } : {};
  },
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (!isStaff(me)) throw redirect({ to: "/home" });
  },
  head: () => ({
    meta: [
      { title: `Admin — ${DEFAULT_BRAND}` },
      { name: "description", content: "Platform overview, members, moderation, money and settings." },
      { property: "og:title", content: `Admin — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Platform overview, members, moderation and settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  component: Admin,
});

function Admin() {
  const me = useMe();
  const { tab, section } = Route.useSearch();
  const current: Tab = tab ?? "overview";
  const admin = isAdmin(me);
  const tabs = TABS.filter((item) => admin || !ADMIN_ONLY.includes(item.id));

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-5 pb-8">
      <h1 className="text-2xl font-bold">Admin</h1>
      <p className="text-sm text-muted-foreground">
        {admin ? "You have full admin access." : "You have moderator access: content and reports."}
      </p>
      <nav aria-label="Admin sections" className="no-scrollbar -mx-4 mt-5 flex gap-1 overflow-x-auto px-4">
        {tabs.map((item) => (
          <Link
            key={item.id}
            to="/admin"
            search={item.id === "overview" ? {} : { tab: item.id }}
            aria-current={item.id === current ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors",
              item.id === current && "bg-accent text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">
        {current === "overview" ? <Overview /> : null}
        {current === "users" && admin ? <UsersTab /> : null}
        {current === "content" ? <ContentTab /> : null}
        {current === "reports" ? <ReportsTab /> : null}
        {current === "money" && admin ? <MoneyTab section={section ?? "overview"} /> : null}
        {current === "calls" && admin ? <CallsTab /> : null}
        {current === "growth" && admin ? <GrowthTab /> : null}
        {current === "collabs" && admin ? <CollabsAdminTab /> : null}
        {current === "settings" && admin ? <SettingsTab /> : null}
      </div>
    </div>
  );
}

function Overview() {
  const { data, isPending, error } = useQuery(adminStatsQuery);
  if (isPending) return <ListSkeleton rows={3} />;
  if (error) return <p className="text-sm text-destructive">{error.message}</p>;
  const cards = [
    { label: "Members", value: data.users, icon: Users },
    { label: "Creators", value: data.creators, icon: BadgeCheck },
    { label: "New members, 7 days", value: data.new_users_7d, icon: UserPlus },
    { label: "Viewers today", value: data.active_viewers_today, icon: Eye },
    { label: "Videos", value: data.videos, icon: Video },
    { label: "Posts", value: data.posts, icon: StickyNote },
    { label: "Total video views", value: data.views, icon: Eye },
    { label: "Open reports", value: data.open_reports, icon: Flag },
    { label: "Creator requests waiting", value: data.pending_creators, icon: UserPlus },
  ];
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-border bg-card p-4">
            <card.icon className="size-5 text-primary" />
            <dd className="mt-3 font-display text-3xl font-bold">{formatCount(card.value)}</dd>
            <dt className="mt-1 text-sm text-muted-foreground">{card.label}</dt>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-muted-foreground">
        Sample profiles and sample content are not counted. Revenue, payouts and earnings are under Money.
      </p>
    </>
  );
}

function useAdminAction(invalidate: string[]) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onSuccess: () => {
      toast.success("Done");
      for (const key of invalidate) void queryClient.invalidateQueries({ queryKey: ["admin", key] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
    },
    onError: (error) => toast.error(error.message),
  });
}

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={status === "active" || status === "published" || status === "visible" ? "secondary" : "destructive"}>
      {status}
    </Badge>
  );
}

function UsersTab() {
  const [term, setTerm] = useState("");
  const [applied, setApplied] = useState("");
  const [page, setPage] = useState(0);
  const [pending, setPending] = useState<{ user: Profile; status: "suspended" | "banned" } | null>(null);
  const { data, isPending } = useQuery(adminUsersQuery(applied, page));
  const action = useAdminAction(["users"]);

  return (
    <div className="space-y-4">
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          setPage(0);
          setApplied(term);
        }}
        className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"
      >
        <Input
          value={term}
          placeholder="Search by name or username"
          aria-label="Search members"
          onChange={(event) => setTerm(event.target.value)}
        />
        <Button type="submit" variant="secondary">
          <Search /> Search
        </Button>
      </form>

      {isPending ? (
        <ListSkeleton />
      ) : !data || data.length === 0 ? (
        <EmptyState icon={Users} title="No members found" text="Try a different search." />
      ) : (
        <ul className="space-y-2">
          {data.map((user) => (
            <li key={user.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <UserAvatar person={user} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <span className="truncate">{user.display_name || user.username || "Not set up yet"}</span>
                    {user.is_verified ? <VerifiedBadge /> : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.username ? `@${user.username}` : "No username"} · joined {timeAgo(user.created_at)} ago ·{" "}
                    {formatCount(user.followers_count)} {user.followers_count === 1 ? "follower" : "followers"}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={user.status} />
                {user.is_creator ? <Badge>Creator</Badge> : null}
                {user.creator_status === "pending" ? (
                  <>
                    <Badge variant="outline">Wants to be a {user.creator_category} creator</Badge>
                    <Button
                      size="sm"
                      disabled={action.isPending}
                      onClick={() => action.mutate(() => adminActions.reviewCreator(user.id, true))}
                    >
                      <Check /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={action.isPending}
                      onClick={() => action.mutate(() => adminActions.reviewCreator(user.id, false))}
                    >
                      <X /> Decline
                    </Button>
                  </>
                ) : null}
                <span className="grow" />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={action.isPending}
                  onClick={() => action.mutate(() => adminActions.setVerified(user.id, !user.is_verified))}
                >
                  {user.is_verified ? "Remove badge" : "Verify"}
                </Button>
                {user.status === "active" ? (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => setPending({ user, status: "suspended" })}>
                      Suspend
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setPending({ user, status: "banned" })}>
                      Ban
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    disabled={action.isPending}
                    onClick={() => action.mutate(() => adminActions.setUserStatus(user.id, "active"))}
                  >
                    Reactivate
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-between">
        <Button variant="ghost" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>
          Previous
        </Button>
        <Button variant="ghost" disabled={!data || data.length < 20} onClick={() => setPage((value) => value + 1)}>
          Next
        </Button>
      </div>

      {pending ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setPending(null);
          }}
          title={`${pending.status === "banned" ? "Ban" : "Suspend"} @${pending.user.username ?? "this member"}?`}
          description={
            pending.status === "banned"
              ? "They will be locked out of the app until an admin reactivates them."
              : "They can still browse, but can't post, like, comment or follow until reactivated."
          }
          confirmLabel={pending.status === "banned" ? "Ban member" : "Suspend member"}
          onConfirm={() => {
            action.mutate(() => adminActions.setUserStatus(pending.user.id, pending.status));
            setPending(null);
          }}
        />
      ) : null}
    </div>
  );
}

function ContentRow({
  title,
  meta,
  status,
  thumbnail,
  action,
}: {
  title: string;
  meta: string;
  status: string;
  thumbnail: string | null;
  action: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <span className="size-14 overflow-hidden rounded-xl bg-muted">
        {thumbnail ? <img src={thumbnail} alt="" loading="lazy" className="size-full object-cover" /> : null}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{title || "No caption"}</p>
        <p className="truncate text-xs text-muted-foreground">{meta}</p>
        <div className="mt-1">
          <StatusBadge status={status} />
        </div>
      </div>
      {action}
    </li>
  );
}

function ContentTab() {
  const { data, isPending } = useQuery(adminContentQuery);
  const action = useAdminAction(["content"]);
  if (isPending) return <ListSkeleton />;
  if (!data) return null;

  const toggle = (type: "video" | "post", id: string, status: string) => (
    <Button
      size="sm"
      variant={status === "published" ? "destructive" : "secondary"}
      disabled={action.isPending}
      onClick={() => action.mutate(() => adminActions.setContentRemoved(type, id, status === "published"))}
    >
      {status === "published" ? "Remove" : "Restore"}
    </Button>
  );

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-lg font-bold">Latest videos</h2>
        {data.videos.length === 0 ? (
          <p className="text-sm text-muted-foreground">No videos yet.</p>
        ) : (
          <ul className="space-y-2">
            {data.videos.map((video) => (
              <ContentRow
                key={video.id}
                title={video.caption}
                meta={`@${video.author.username} · ${timeAgo(video.created_at)} · ${formatCount(video.views_count)} views${video.is_sample ? " · sample" : ""}`}
                status={video.status}
                thumbnail={video.thumbnail_url}
                action={toggle("video", video.id, video.status)}
              />
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">Latest posts</h2>
        {data.posts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No posts yet.</p>
        ) : (
          <ul className="space-y-2">
            {data.posts.map((post) => (
              <ContentRow
                key={post.id}
                title={post.body}
                meta={`@${post.author.username} · ${timeAgo(post.created_at)}${post.is_sample ? " · sample" : ""}`}
                status={post.status}
                thumbnail={post.media[0]?.url ?? null}
                action={toggle("post", post.id, post.status)}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ReportsTab() {
  const { data, isPending } = useQuery(adminReportsQuery);
  const action = useAdminAction(["reports", "content"]);
  if (isPending) return <ListSkeleton />;
  if (!data || data.length === 0) {
    return <EmptyState icon={Flag} title="No reports" text="When members report something, it shows up here." />;
  }
  return (
    <ul className="space-y-2">
      {data.map((report) => (
        <li key={report.id} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={report.status === "open" ? "destructive" : "secondary"}>{report.status}</Badge>
            <Badge variant="outline">{report.target_type === "user" ? "profile" : report.target_type}</Badge>
            <span className="text-xs text-muted-foreground">
              {timeAgo(report.created_at)} · by @{report.reporter?.username ?? "member"}
            </span>
          </div>
          <p className="mt-2 font-medium">{report.reason}</p>
          {report.details ? <p className="mt-1 text-sm text-muted-foreground">{report.details}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {report.target_type === "video" ? (
              <Button asChild size="sm" variant="secondary">
                <Link to="/v/$videoId" params={{ videoId: report.target_id }}>
                  View video
                </Link>
              </Button>
            ) : null}
            {report.status === "open" ? (
              <>
                {report.target_type !== "user" && report.target_type !== "call" ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={action.isPending}
                    onClick={() =>
                      action.mutate(async () => {
                        const type = report.target_type as "video" | "post" | "comment";
                        await adminActions.setContentRemoved(type, report.target_id, true);
                        await adminActions.resolveReport(report.id, "resolved");
                      })
                    }
                  >
                    Remove {report.target_type} and resolve
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  disabled={action.isPending}
                  onClick={() => action.mutate(() => adminActions.resolveReport(report.id, "resolved"))}
                >
                  Mark resolved
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={action.isPending}
                  onClick={() => action.mutate(() => adminActions.resolveReport(report.id, "dismissed"))}
                >
                  Dismiss
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                disabled={action.isPending}
                onClick={() => action.mutate(() => adminActions.resolveReport(report.id, "open"))}
              >
                Reopen
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function SettingsTab() {
  const queryClient = useQueryClient();
  const { data } = useQuery(settingsQuery);
  if (!data) return <ListSkeleton rows={2} />;
  return (
    <SettingsForm
      key={`${data.brandName}-${data.minAge}-${data.sampleContent}`}
      initial={data}
      onSaved={() => void queryClient.invalidateQueries()}
    />
  );
}

function SettingsForm({
  initial,
  onSaved,
}: {
  initial: { brandName: string; minAge: number; sampleContent: boolean };
  onSaved: () => void;
}) {
  const [brand, setBrand] = useState(initial.brandName);
  const [minAge, setMinAge] = useState(String(initial.minAge));
  const save = useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onSuccess: () => {
      toast.success("Setting saved");
      onSaved();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">App name</h2>
        <p className="mt-1 text-sm text-muted-foreground">Shown in the navigation, sign-in pages and welcome page.</p>
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            const name = brand.trim();
            if (name.length < 2 || name.length > 30) {
              toast.error("The name must be 2-30 characters.");
              return;
            }
            save.mutate(() => adminActions.setSetting("brand_name", name));
          }}
          className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3"
        >
          <div className="space-y-2">
            <Label htmlFor="brand-name">Name</Label>
            <Input id="brand-name" value={brand} maxLength={30} onChange={(event) => setBrand(event.target.value)} />
          </div>
          <Button type="submit" disabled={save.isPending}>
            Save
          </Button>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div>
            <h2 className="text-lg font-bold">Sample content</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Shows the labelled sample creators, videos and posts. Turn this off before you launch.
            </p>
          </div>
          <Switch
            checked={initial.sampleContent}
            aria-label="Show sample content"
            disabled={save.isPending}
            onCheckedChange={(checked) => save.mutate(() => adminActions.setSetting("sample_content_enabled", checked))}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">Minimum age</h2>
        <p className="mt-1 text-sm text-muted-foreground">New members must be at least this old to finish signing up.</p>
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            const age = Number(minAge);
            if (!Number.isInteger(age) || age < 13 || age > 21) {
              toast.error("Choose an age between 13 and 21.");
              return;
            }
            save.mutate(() => adminActions.setSetting("min_age", age));
          }}
          className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3"
        >
          <div className="space-y-2">
            <Label htmlFor="min-age">Years</Label>
            <Input
              id="min-age"
              type="number"
              min={13}
              max={21}
              value={minAge}
              onChange={(event) => setMinAge(event.target.value)}
            />
          </div>
          <Button type="submit" disabled={save.isPending}>
            Save
          </Button>
        </form>
      </section>

      <SettingsPreview />
    </div>
  );
}
