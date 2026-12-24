import { Clock, Percent, Share2, UserCheck } from "lucide-react";

import { PreviewNotice } from "@/components/preview-notice";
import { PREVIEW_INSIGHTS } from "@/lib/preview-data";
import { formatCount } from "@/lib/rules";

/** Audience detail for Creator Studio. Runs on example numbers until watch-time tracking is saved. */
export function StudioInsights() {
  const data = PREVIEW_INSIGHTS;
  const tiles = [
    { label: "Unique viewers", value: formatCount(data.uniqueViewers), icon: UserCheck },
    { label: "Shares", value: formatCount(data.shares), icon: Share2 },
    { label: "Watch time", value: `${formatCount(data.watchHours)} h`, icon: Clock },
    { label: "Completion rate", value: `${data.completionRate}%`, icon: Percent },
  ];
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-bold">Audience insights</h2>
      <PreviewNotice text="Sample preview: the numbers in this section are examples, not your real audience data. Unique viewers, shares, watch time and retention are not measured yet." />
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl border border-border bg-card p-4">
            <tile.icon className="size-5 text-primary" />
            <dd className="mt-3 font-display text-2xl font-bold">{tile.value}</dd>
            <dt className="mt-1 text-sm text-muted-foreground">{tile.label}</dt>
          </div>
        ))}
      </dl>
      <div className="mt-3 rounded-2xl border border-border bg-card p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
          <h3 className="font-semibold">Audience retention</h3>
          <p className="text-xs text-muted-foreground">Average watch: {data.avgWatchSeconds}s</p>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Share of viewers still watching at each point of a video.</p>
        <ol className="mt-4 grid h-36 grid-cols-10 items-end gap-1.5" aria-label="Audience retention by tenth of the video">
          {data.retention.map((value, index) => (
            <li key={index} className="flex h-full flex-col justify-end text-center">
              <span className="text-[10px] text-muted-foreground">{value}%</span>
              <span className="mt-1 block rounded-t-md bg-brand-gradient" style={{ height: `${value * 0.8}%` }} aria-hidden />
            </li>
          ))}
        </ol>
        <div className="mt-1 grid grid-cols-[auto_minmax(0,1fr)_auto] text-[10px] text-muted-foreground">
          <span>Start</span>
          <span />
          <span>End</span>
        </div>
      </div>
    </section>
  );
}
