import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, ChevronRight, Handshake, MessagesSquare, Phone, Settings, Target, Trophy, Wallet } from "lucide-react";

import { LegalLinks } from "@/components/legal-page";
import { Page, PageTitle } from "@/components/page-parts";
import { pageMeta } from "@/lib/head";

const LINKS = [
  { to: "/notifications", label: "Notifications", text: "Likes, comments, followers and gifts", icon: Bell },
  { to: "/rewards", label: "Rewards", text: "Missions, streak and badges", icon: Target },
  { to: "/leaderboard", label: "Leaderboard", text: "Top creators, gifters and streaks", icon: Trophy },
  { to: "/collabs", label: "Collabs", text: "Find creators to work with", icon: Handshake },
  { to: "/community", label: "Community", text: "Polls, Q&A and ask-me-anything", icon: MessagesSquare },
  { to: "/wallet", label: "Wallet", text: "Coins, gifts and purchases", icon: Wallet },
  { to: "/calls", label: "Calls", text: "Call history and settings", icon: Phone },
  { to: "/settings", label: "Settings", text: "Profile, alerts, privacy and help", icon: Settings },
] as const;

export const Route = createFileRoute("/_authenticated/_app/more")({
  head: () => pageMeta("More", "Notifications, rewards, leaderboard, collabs, community, wallet and calls."),
  component: More,
});

function More() {
  return (
    <Page>
      <PageTitle title="More" />
      <ul className="space-y-2">
        {LINKS.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <item.icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">{item.label}</span>
                <span className="block truncate text-sm text-muted-foreground">{item.text}</span>
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <LegalLinks className="mt-6 justify-center" />
    </Page>
  );
}
