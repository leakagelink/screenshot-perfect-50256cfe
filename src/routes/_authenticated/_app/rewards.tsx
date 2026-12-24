import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Check, Coins, Flame, Lock, Trophy } from "lucide-react";
import { useState } from "react";

import { Page, PageTitle } from "@/components/page-parts";
import { PreviewNotice } from "@/components/preview-notice";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { pageMeta } from "@/lib/head";
import { PREVIEW_BADGES, PREVIEW_MISSIONS, PREVIEW_REWARD_HISTORY, PREVIEW_STREAK, type PreviewMission } from "@/lib/preview-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/rewards")({
  head: () => pageMeta("Rewards", "Daily, weekly and monthly missions, your streak, badges and reward history."),
  component: Rewards,
});

function Rewards() {
  const [claimed, setClaimed] = useState<string[]>([]);
  const daily = PREVIEW_MISSIONS.filter((mission) => mission.period === "daily");
  const weekly = PREVIEW_MISSIONS.filter((mission) => mission.period === "weekly");
  const monthly = PREVIEW_MISSIONS.filter((mission) => mission.period === "monthly");
  const claim = (id: string) => setClaimed((list) => [...list, id]);

  return (
    <Page>
      <PageTitle
        title="Rewards"
        action={
          <Button asChild variant="secondary" size="sm" className="rounded-full">
            <Link to="/leaderboard">
              <Trophy /> Leaderboard
            </Link>
          </Button>
        }
      />
      <PreviewNotice text="Sample preview: missions, streaks and badges here are examples. Claiming a reward does not add coins to your wallet yet." />

      <section className="rounded-3xl bg-brand-gradient p-5 text-primary-foreground shadow-glow">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <p className="text-sm opacity-90">Current streak</p>
            <p className="font-display text-4xl font-bold">{PREVIEW_STREAK.current} days</p>
            <p className="mt-1 text-sm opacity-90">Best: {PREVIEW_STREAK.best} days</p>
          </div>
          <Flame className="size-14 shrink-0" />
        </div>
        <ol className="mt-5 grid grid-cols-7 gap-1.5">
          {PREVIEW_STREAK.days.map((day) => (
            <li key={day.label} className="text-center text-[11px]">
              <span
                className={cn(
                  "mx-auto flex aspect-square w-full max-w-11 items-center justify-center rounded-xl border border-on-media/40 text-xs font-bold",
                  day.done ? "bg-on-media text-primary" : "bg-scrim/20",
                )}
              >
                {day.done ? <Check className="size-4" aria-label="Done" /> : `+${day.reward}`}
              </span>
              <span className="mt-1 block opacity-90">{day.label}</span>
            </li>
          ))}
        </ol>
      </section>

      <MissionList title="Daily missions" note="Resets at midnight" missions={daily} claimed={claimed} onClaim={claim} />
      <MissionList title="Weekly missions" note="Resets on Monday" missions={weekly} claimed={claimed} onClaim={claim} />
      <MissionList title="Monthly challenges" note="Resets on the 1st" missions={monthly} claimed={claimed} onClaim={claim} />

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">Badges</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {PREVIEW_BADGES.map((badge) => (
            <li
              key={badge.id}
              className={cn("rounded-2xl border border-border bg-card p-4 text-center", !badge.earned && "opacity-60")}
            >
              <span
                className={cn(
                  "mx-auto flex size-12 items-center justify-center rounded-full",
                  badge.earned ? "bg-brand-gradient text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {badge.earned ? <Award className="size-6" /> : <Lock className="size-5" />}
              </span>
              <p className="mt-2 text-sm font-semibold">{badge.name}</p>
              <p className="text-xs text-muted-foreground">{badge.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold">Reward history</h2>
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {PREVIEW_REWARD_HISTORY.map((item) => (
            <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{item.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {item.kind} · {item.when}
                </span>
              </span>
              <span className="flex items-center gap-1 text-sm font-semibold">
                <Coins className="size-3.5 text-primary" /> +{item.coins}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}

function MissionList({
  title,
  note,
  missions,
  claimed,
  onClaim,
}: {
  title: string;
  note: string;
  missions: PreviewMission[];
  claimed: string[];
  onClaim: (id: string) => void;
}) {
  return (
    <section className="mt-8">
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        <span className="text-xs text-muted-foreground">{note}</span>
      </div>
      <ul className="space-y-3">
        {missions.map((mission) => {
          const done = mission.progress >= mission.goal;
          const isClaimed = claimed.includes(mission.id);
          return (
            <li key={mission.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{mission.title}</p>
                  <p className="text-sm text-muted-foreground">{mission.text}</p>
                </div>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                  <Coins className="size-3.5" /> +{mission.reward}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div>
                  <Progress value={(Math.min(mission.progress, mission.goal) / mission.goal) * 100} className="h-2" />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {Math.min(mission.progress, mission.goal)} of {mission.goal}
                  </p>
                </div>
                <Button
                  size="sm"
                  className={cn("rounded-full", done && !isClaimed && "bg-brand-gradient")}
                  variant={done && !isClaimed ? "default" : "secondary"}
                  disabled={!done || isClaimed}
                  onClick={() => onClaim(mission.id)}
                >
                  {isClaimed ? "Claimed" : done ? "Claim" : "In progress"}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
