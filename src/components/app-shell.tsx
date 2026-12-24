import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  Compass,
  Handshake,
  Home,
  MessageCircle,
  MessagesSquare,
  Phone,
  Plus,
  ShieldCheck,
  Target,
  Trophy,
  User,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";

import { BrandLockup, BrandMark } from "@/components/brand-mark";
import { IncomingCall } from "@/components/incoming-call";
import { useMe } from "@/hooks/use-me";
import { isStaff } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/create", label: "Create", icon: Plus },
  { to: "/chat", label: "Chat", icon: MessageCircle },
  { to: "/profile", label: "Profile", icon: User },
] as const;

const SIDE = [
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/rewards", label: "Rewards", icon: Target },
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/collabs", label: "Collabs", icon: Handshake },
  { to: "/community", label: "Community", icon: MessagesSquare },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const staff = isStaff(me);

  return (
    <div className="min-h-dvh md:pl-20 lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col border-r border-border bg-background px-3 py-5 md:flex lg:w-60">
        <Link to="/home" className="mb-8 flex items-center justify-center lg:justify-start lg:px-2" aria-label="Home">
          <BrandMark className="lg:hidden" />
          <BrandLockup className="hidden lg:inline-flex" />
        </Link>
        <nav aria-label="Main" className="no-scrollbar flex flex-1 flex-col gap-1 overflow-y-auto">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground lg:justify-start"
              activeProps={{ className: "bg-accent text-foreground font-semibold" }}
            >
              <item.icon className="size-5 shrink-0" />
              <span className="hidden lg:inline">{item.label}</span>
            </Link>
          ))}
          <Link
            to="/wallet"
            className="flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground lg:justify-start"
            activeProps={{ className: "bg-accent text-foreground font-semibold" }}
            aria-label="Wallet"
          >
            <Wallet className="size-5 shrink-0" />
            <span className="hidden lg:inline">Wallet</span>
          </Link>
          <Link
            to="/calls"
            className="flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground lg:justify-start"
            activeProps={{ className: "bg-accent text-foreground font-semibold" }}
            aria-label="Calls"
          >
            <Phone className="size-5 shrink-0" />
            <span className="hidden lg:inline">Calls</span>
          </Link>
          {SIDE.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.label}
              className="flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground lg:justify-start"
              activeProps={{ className: "bg-accent text-foreground font-semibold" }}
            >
              <item.icon className="size-5 shrink-0" />
              <span className="hidden lg:inline">{item.label}</span>
            </Link>
          ))}
          {me.profile.is_creator ? (
            <Link
              to="/studio"
              className="flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground lg:justify-start"
              activeProps={{ className: "bg-accent text-foreground font-semibold" }}
              aria-label="Creator Studio"
            >
              <BarChart3 className="size-5 shrink-0" />
              <span className="hidden lg:inline">Creator Studio</span>
            </Link>
          ) : null}
          {staff ? (
            <Link
              to="/admin"
              className="mt-auto flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground lg:justify-start"
              activeProps={{ className: "bg-accent text-foreground font-semibold" }}
            >
              <ShieldCheck className="size-5 shrink-0" />
              <span className="hidden lg:inline">Admin</span>
            </Link>
          ) : null}
        </nav>
      </aside>

      {me.profile.status === "suspended" ? (
        <p role="status" className="bg-destructive px-4 py-2 text-center text-sm text-destructive-foreground">
          Your account is suspended. You can browse, but posting, liking, commenting and following are paused.
        </p>
      ) : null}

      <IncomingCall />
      <main className="pb-16 md:pb-0">{children}</main>

      <nav
        aria-label="Main"
        className="glass pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 items-center border-x-0 border-b-0 md:hidden"
      >
        {NAV.map((item) =>
          item.to === "/create" ? (
            <Link key={item.to} to={item.to} aria-label="Create" className="flex justify-center">
              <span className="flex h-10 w-14 items-center justify-center rounded-2xl bg-brand-gradient text-primary-foreground shadow-glow">
                <Plus className="size-6" />
              </span>
            </Link>
          ) : (
            <Link
              key={item.to}
              to={item.to}
              className={cn("flex flex-col items-center gap-0.5 text-[11px] text-muted-foreground")}
              activeProps={{ className: "text-foreground font-semibold" }}
            >
              <item.icon className="size-5" />
              {item.label}
            </Link>
          ),
        )}
      </nav>
    </div>
  );
}
