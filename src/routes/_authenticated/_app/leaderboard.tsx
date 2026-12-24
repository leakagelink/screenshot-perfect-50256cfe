import { createFileRoute, Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";

import { Page, PageTitle } from "@/components/page-parts";
import { PreviewNotice } from "@/components/preview-notice";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { pageMeta } from "@/lib/head";
import { PREVIEW_LEADERBOARD, type LeaderboardKind, type LeaderboardRow } from "@/lib/preview-data";
import { formatCount } from "@/lib/rules";
import { cn } from "@/lib/utils";

const BOARDS: { id: LeaderboardKind; label: string }[] = [
  { id: "creators", label: "Top creators" },
  { id: "gifters", label: "Top gifters" },
  { id: "streaks", label: "Longest streaks" },
];
const PERIODS = [
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "all", label: "All time" },
] as const;
type Period = (typeof PERIODS)[number]["id"];
/** Sample numbers are scaled per period so the three views differ. */
const SCALE: Record<Period, number> = { week: 1, month: 4, all: 21 };

export const Route = createFileRoute("/_authenticated/_app/leaderboard")({
  validateSearch: (search: Record<string, unknown>): { board?: LeaderboardKind; period?: Period } => {
    const board = BOARDS.find((item) => item.id === search["board"])?.id;
    const period = PERIODS.find((item) => item.id === search["period"])?.id;
    return { ...(board && board !== "creators" ? { board } : {}), ...(period && period !== "week" ? { period } : {}) };
  },
  head: () => pageMeta("Leaderboard", "Top creators, top gifters and the longest streaks."),
  component: Leaderboard,
});

function Leaderboard() {
  const search = Route.useSearch();
  const board = search.board ?? "creators";
  const period = search.period ?? "week";
  const data = PREVIEW_LEADERBOARD[board];
  const scale = board === "streaks" ? 1 : SCALE[period];
  const rows = data.rows.map((row) => ({ ...row, value: row.value * scale }));
  const podium = [rows[1], rows[0], rows[2]];

  return (
    <Page>
      <PageTitle title="Leaderboard" />
      <PreviewNotice text="Sample preview: these rankings are example numbers, not real member activity." />

      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto text-sm">
        {BOARDS.map((item) => (
          <Link
            key={item.id}
            to="."
            from={Route.fullPath}
            search={(prev) => ({ ...(prev.period ? { period: prev.period } : {}), ...(item.id === "creators" ? {} : { board: item.id }) })}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5",
              board === item.id ? "bg-primary font-semibold text-primary-foreground" : "bg-secondary text-secondary-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>
      {board === "streaks" ? null : (
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 text-sm">
          {PERIODS.map((item) => (
            <Link
              key={item.id}
              to="."
              from={Route.fullPath}
              search={(prev) => ({ ...(prev.board ? { board: prev.board } : {}), ...(item.id === "week" ? {} : { period: item.id }) })}
              className={cn("rounded-lg py-1.5 text-center", period === item.id ? "bg-background font-semibold shadow-xs" : "text-muted-foreground")}
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}

      <ol className="mb-6 grid grid-cols-3 items-end gap-2" aria-label="Top three">
        {podium.map((row, index) => (row ? <Podium key={row.person.id} row={row} place={index === 1 ? 1 : index === 0 ? 2 : 3} /> : <li key={index} />))}
      </ol>

      <ol className="space-y-1" start={4} aria-label={`Ranked by ${data.unit}`}>
        {rows.slice(3).map((row, index) => (
          <li key={row.person.id} className="grid grid-cols-[2rem_auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-3">
            <span className="text-center font-display font-bold text-muted-foreground">{index + 4}</span>
            <UserAvatar person={row.person} />
            <Link to="/u/$username" params={{ username: row.person.username }} className="min-w-0 hover:underline">
              <span className="flex items-center gap-1">
                <span className="truncate font-semibold">{row.person.display_name}</span>
                {row.person.is_verified ? <VerifiedBadge /> : null}
              </span>
              <span className="block truncate text-xs text-muted-foreground">@{row.person.username}</span>
            </Link>
            <span className="text-right text-sm font-semibold">{formatCount(row.value)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-center text-xs text-muted-foreground">Ranked by {data.unit}.</p>
    </Page>
  );
}

function Podium({ row, place }: { row: LeaderboardRow; place: 1 | 2 | 3 }) {
  return (
    <li className="min-w-0 text-center">
      <div className="relative mx-auto w-fit">
        {place === 1 ? <Crown className="absolute -top-6 left-1/2 size-6 -translate-x-1/2 text-primary" aria-hidden /> : null}
        <UserAvatar person={row.person} className={cn("mx-auto border-2 border-primary", place === 1 ? "size-20 text-2xl" : "size-14 text-lg")} />
      </div>
      <Link to="/u/$username" params={{ username: row.person.username }} className="mt-2 block truncate text-sm font-semibold hover:underline">
        {row.person.display_name}
      </Link>
      <p className="text-xs text-muted-foreground">{formatCount(row.value)}</p>
      <div
        className={cn(
          "mt-2 flex items-center justify-center rounded-t-2xl font-display text-2xl font-bold",
          place === 1 ? "h-24 bg-brand-gradient text-primary-foreground" : place === 2 ? "h-16 bg-accent text-accent-foreground" : "h-12 bg-secondary text-secondary-foreground",
        )}
      >
        {place}
      </div>
    </li>
  );
}
