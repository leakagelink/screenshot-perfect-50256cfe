import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, CheckCheck, Gift, Heart, Megaphone, MessageCircle, Phone, Target, UserPlus, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { EmptyState, Page, PageTitle } from "@/components/page-parts";
import { PreviewNotice } from "@/components/preview-notice";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { pageMeta } from "@/lib/head";
import { PREVIEW_NOTIFICATIONS, type NotificationKind } from "@/lib/preview-data";
import { cn } from "@/lib/utils";

const ICONS: Record<NotificationKind, LucideIcon> = {
  like: Heart,
  comment: MessageCircle,
  follow: UserPlus,
  gift: Gift,
  call: Phone,
  reward: Target,
  system: Megaphone,
};

export const Route = createFileRoute("/_authenticated/_app/notifications")({
  validateSearch: (search: Record<string, unknown>): { show?: "unread" } =>
    search["show"] === "unread" ? { show: "unread" } : {},
  head: () => pageMeta("Notifications", "Likes, comments, new followers, gifts and updates about your account."),
  component: Notifications,
});

function Notifications() {
  const { show } = Route.useSearch();
  const [items, setItems] = useState(PREVIEW_NOTIFICATIONS);
  const unread = items.filter((item) => item.unread).length;
  const shown = show === "unread" ? items.filter((item) => item.unread) : items;
  const groups = (["Today", "This week"] as const)
    .map((group) => ({ group, rows: shown.filter((item) => item.group === group) }))
    .filter((entry) => entry.rows.length > 0);

  return (
    <Page>
      <PageTitle
        title="Notifications"
        action={
          <Button
            variant="ghost"
            size="sm"
            disabled={unread === 0}
            onClick={() => setItems((list) => list.map((item) => ({ ...item, unread: false })))}
          >
            <CheckCheck /> Mark all read
          </Button>
        }
      />
      <PreviewNotice />
      <div className="mb-4 flex gap-2 text-sm">
        <Link
          to="."
          from={Route.fullPath}
          search={{}}
          className={cn("rounded-full px-4 py-1.5", show ? "bg-secondary text-secondary-foreground" : "bg-primary font-semibold text-primary-foreground")}
        >
          All
        </Link>
        <Link
          to="."
          from={Route.fullPath}
          search={{ show: "unread" }}
          className={cn("rounded-full px-4 py-1.5", show ? "bg-primary font-semibold text-primary-foreground" : "bg-secondary text-secondary-foreground")}
        >
          Unread{unread ? ` (${unread})` : ""}
        </Link>
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={Bell} title="You're all caught up" text="New likes, comments, followers and gifts will show up here." />
      ) : (
        groups.map(({ group, rows }) => (
          <section key={group} className="mb-6">
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{group}</h2>
            <ul className="space-y-1">
              {rows.map((item) => {
                const Icon = ICONS[item.kind];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setItems((list) => list.map((row) => (row.id === item.id ? { ...row, unread: false } : row)))}
                      className={cn(
                        "grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-accent",
                        item.unread && "bg-accent/60",
                      )}
                    >
                      <span className="relative">
                        {item.person ? (
                          <UserAvatar person={item.person} className="size-11" />
                        ) : (
                          <span className="flex size-11 items-center justify-center rounded-full bg-brand-gradient text-primary-foreground">
                            <Icon className="size-5" />
                          </span>
                        )}
                        {item.person ? (
                          <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground">
                            <Icon className="size-2.5" />
                          </span>
                        ) : null}
                      </span>
                      <span className="min-w-0 text-sm">
                        {item.person ? <span className="font-semibold">{item.person.display_name} </span> : null}
                        <span>{item.text}</span>
                        <span className="block text-xs text-muted-foreground">{item.time} ago</span>
                      </span>
                      {item.unread ? <span className="size-2.5 rounded-full bg-primary" aria-label="Unread" /> : <span />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </Page>
  );
}
