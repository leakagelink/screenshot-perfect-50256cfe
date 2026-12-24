import { Coins, Pin, PinOff, Plus } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { PreviewNotice } from "@/components/preview-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { UserAvatar } from "@/components/user-avatar";
import {
  PREVIEW_ADMIN_CAMPAIGNS,
  PREVIEW_ADMIN_COLLABS,
  PREVIEW_ADMIN_DISPUTES,
  PREVIEW_ADMIN_TRENDING,
  PREVIEW_BADGES,
  PREVIEW_MISSIONS,
} from "@/lib/preview-data";
import { formatCount } from "@/lib/rules";

// Admin sections for features that have no saved data yet. Everything here is local and labelled as a sample.

const sample = (what: string) => toast("Sample only", { description: `${what} is not saved yet.` });

function Section({ title, text, action, children }: { title: string; text?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{title}</h2>
          {text ? <p className="mt-1 text-sm text-muted-foreground">{text}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Toggle({ id, label, text, defaultOn }: { id: string; label: string; text?: string; defaultOn: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
      <Label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-medium">{label}</span>
        {text ? <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{text}</span> : null}
      </Label>
      <Switch id={id} checked={on} onCheckedChange={setOn} />
    </li>
  );
}

function NumberField({ id, label, defaultValue, suffix }: { id: string; label: string; defaultValue: number; suffix: string }) {
  const [value, setValue] = useState(String(defaultValue));
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <Input id={id} type="number" min={0} value={value} onChange={(event) => setValue(event.target.value)} />
        <span className="text-sm text-muted-foreground">{suffix}</span>
      </div>
    </div>
  );
}

function Choice({ id, label, options }: { id: string; label: string; options: readonly string[] }) {
  const [value, setValue] = useState(options[0] ?? "");
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const STATUS_STYLE: Record<string, "secondary" | "outline" | "destructive"> = {
  Running: "secondary",
  Open: "secondary",
  Scheduled: "outline",
  "Waiting for review": "outline",
  Ended: "destructive",
};

export function GrowthTab() {
  const [missions, setMissions] = useState(() => PREVIEW_MISSIONS.map((mission) => ({ ...mission, active: true })));
  const [trending, setTrending] = useState(PREVIEW_ADMIN_TRENDING);

  return (
    <div className="space-y-4">
      <PreviewNotice text="Sample preview: missions, rewards, leaderboards, trending categories and campaigns here are examples. Changes are not saved and do not affect members yet." />

      <Section
        title="Missions"
        text="What members can complete for bonus coins."
        action={
          <Button size="sm" variant="secondary" className="rounded-full" onClick={() => sample("A new mission")}>
            <Plus /> New
          </Button>
        }
      >
        <ul className="divide-y divide-border">
          {missions.map((mission) => (
            <li key={mission.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-3">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{mission.title}</span>
                <span className="block truncate text-xs text-muted-foreground capitalize">{mission.period}</span>
              </span>
              <span className="flex items-center gap-1 text-sm font-semibold">
                <Coins className="size-3.5 text-primary" /> {mission.reward}
              </span>
              <Switch
                checked={mission.active}
                aria-label={`${mission.title} active`}
                onCheckedChange={(checked) =>
                  setMissions((list) => list.map((item) => (item.id === mission.id ? { ...item, active: checked } : item)))
                }
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Streak and badge rewards" text="Bonus coins for daily visits and for earning badges.">
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField id="growth-streak-daily" label="Daily visit" defaultValue={1} suffix="coins" />
          <NumberField id="growth-streak-week" label="7-day streak" defaultValue={10} suffix="coins" />
          <NumberField id="growth-streak-month" label="30-day streak" defaultValue={100} suffix="coins" />
        </div>
        <ul className="mt-4 flex flex-wrap gap-2 text-xs">
          {PREVIEW_BADGES.map((badge) => (
            <li key={badge.id} className="rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
              {badge.name}
            </li>
          ))}
        </ul>
        <Button className="mt-4" onClick={() => sample("The reward amounts")}>
          Save
        </Button>
      </Section>

      <Section title="Leaderboards" text="Which rankings members can see and how often they reset.">
        <ul className="divide-y divide-border">
          <Toggle id="growth-board-creators" label="Top creators" text="Ranked by gift coins received." defaultOn />
          <Toggle id="growth-board-gifters" label="Top gifters" text="Ranked by coins gifted." defaultOn />
          <Toggle id="growth-board-streaks" label="Longest streaks" defaultOn />
        </ul>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Choice id="growth-board-reset" label="Reset" options={["Every week", "Every month", "Never"]} />
          <NumberField id="growth-board-prize" label="Prize for first place" defaultValue={500} suffix="coins" />
        </div>
      </Section>

      <Section title="Trending categories" text="Pinned categories show first on Explore.">
        <ul className="divide-y divide-border">
          {trending.map((item) => (
            <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                <span className="truncate">{item.name}</span>
                {item.pinned ? <Badge variant="secondary">Pinned</Badge> : null}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setTrending((list) => list.map((row) => (row.id === item.id ? { ...row, pinned: !row.pinned } : row)))}
              >
                {item.pinned ? <PinOff /> : <Pin />} {item.pinned ? "Unpin" : "Pin"}
              </Button>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Campaigns"
        text="Time-limited promotions."
        action={
          <Button size="sm" variant="secondary" className="rounded-full" onClick={() => sample("A new campaign")}>
            <Plus /> New
          </Button>
        }
      >
        <ul className="divide-y divide-border">
          {PREVIEW_ADMIN_CAMPAIGNS.map((item) => (
            <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{item.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {item.kind} · {item.window}
                  {item.reach > 0 ? ` · ${formatCount(item.reach)} members reached` : ""}
                </span>
              </span>
              <Badge variant={STATUS_STYLE[item.status] ?? "outline"}>{item.status}</Badge>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

export function CollabsAdminTab() {
  const [listings, setListings] = useState(PREVIEW_ADMIN_COLLABS);
  const [disputes, setDisputes] = useState(PREVIEW_ADMIN_DISPUTES);

  return (
    <div className="space-y-4">
      <PreviewNotice text="Sample preview: collab listings, applications and disputes here are examples. Decisions are not saved and move no coins." />

      <Section title="Listings" text="Collabs members have posted, and how many applied.">
        <ul className="divide-y divide-border">
          {listings.map((item) => (
            <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <UserAvatar person={item.owner} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{item.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  @{item.owner.username} · {item.type} · {item.applications} applications
                </span>
              </span>
              <span className="col-span-2 flex items-center justify-end gap-2 sm:col-span-1">
                <Badge variant={STATUS_STYLE[item.status] ?? "outline"}>{item.status}</Badge>
                {item.status === "Waiting for review" ? (
                  <Button
                    size="sm"
                    onClick={() => setListings((list) => list.map((row) => (row.id === item.id ? { ...row, status: "Open" } : row)))}
                  >
                    Approve
                  </Button>
                ) : null}
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setListings((list) => list.filter((row) => row.id !== item.id))}>
                  Remove
                </Button>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Disputes" text="Problems raised by a creator about a collab.">
        {disputes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open disputes.</p>
        ) : (
          <ul className="space-y-3">
            {disputes.map((item) => (
              <li key={item.id} className="rounded-xl border border-border p-4">
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  @{item.raisedBy.username} against @{item.against.username} · {formatCount(item.coins)} coins held · {item.time} ago
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{item.reason}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setDisputes((list) => list.filter((row) => row.id !== item.id))}>
                    Release coins to @{item.raisedBy.username}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setDisputes((list) => list.filter((row) => row.id !== item.id))}>
                    Return coins to @{item.against.username}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

const FEATURES = [
  { id: "gifts", label: "Gifts" },
  { id: "calls", label: "Audio and video calls" },
  { id: "chat", label: "Chat" },
  { id: "rewards", label: "Missions and rewards" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "collabs", label: "Collabs" },
  { id: "community", label: "Polls, Q&A and challenges" },
  { id: "remix", label: "Duet and remix" },
];

/** Extra settings groups shown under the saved settings on the admin Settings tab. */
export function SettingsPreview() {
  return (
    <div className="space-y-4">
      <PreviewNotice text="Sample preview: the feature, payment, moderation and notification settings below are examples. Changes in them are not saved and do not change the app yet." />

      <Section title="Features" text="Turn whole parts of the app on or off for members.">
        <ul className="divide-y divide-border">
          {FEATURES.map((feature) => (
            <Toggle key={feature.id} id={`feature-${feature.id}`} label={feature.label} defaultOn />
          ))}
        </ul>
      </Section>

      <Section title="Payments" text="How purchases and payouts behave. Prices and rates are under Money.">
        <ul className="divide-y divide-border">
          <Toggle id="pay-purchases" label="Allow coin purchases" text="Needs a connected payment provider." defaultOn={false} />
          <Toggle id="pay-withdrawals" label="Allow withdrawals" defaultOn />
          <Toggle id="pay-auto-approve" label="Approve small earnings automatically" defaultOn={false} />
        </ul>
        <form
          className="mt-3 grid gap-4 sm:grid-cols-2"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            sample("These payment settings");
          }}
        >
          <Choice id="pay-payout-day" label="Payout day" options={["Every Monday", "1st of the month", "On request"]} />
          <NumberField id="pay-daily-limit" label="Daily purchase limit per member" defaultValue={10000} suffix="coins" />
          <Button type="submit" className="sm:col-span-2 sm:justify-self-start">
            Save
          </Button>
        </form>
      </Section>

      <Section title="Moderation" text="What happens to reported or new content.">
        <ul className="divide-y divide-border">
          <Toggle id="mod-review-first" label="Review first videos before they go live" text="Applies to a member's first three uploads." defaultOn={false} />
          <Toggle id="mod-word-filter" label="Hide comments with blocked words" defaultOn />
          <Toggle id="mod-links" label="Block links in comments and chat" defaultOn />
        </ul>
        <form
          className="mt-3 grid gap-4 sm:grid-cols-2"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            sample("These moderation settings");
          }}
        >
          <NumberField id="mod-auto-hide" label="Hide content automatically after" defaultValue={5} suffix="reports" />
          <NumberField id="mod-strikes" label="Suspend an account after" defaultValue={3} suffix="strikes" />
          <Button type="submit" className="sm:col-span-2 sm:justify-self-start">
            Save
          </Button>
        </form>
      </Section>

      <Section title="Notifications" text="Messages the app sends to members.">
        <ul className="divide-y divide-border">
          <Toggle id="note-welcome" label="Welcome message for new members" defaultOn />
          <Toggle id="note-streak" label="Streak reminders" text="Sent in the evening if a member hasn't opened the app." defaultOn />
          <Toggle id="note-creator" label="Weekly summary for creators" defaultOn={false} />
        </ul>
        <form
          className="mt-3 space-y-3"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            toast("Sample only", { description: "The announcement was not sent. Notifications aren't switched on yet." });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="note-announce">Announcement to all members</Label>
            <Input id="note-announce" required maxLength={140} placeholder="New gifts are in the store this week" />
          </div>
          <Button type="submit">Send announcement</Button>
        </form>
      </Section>
    </div>
  );
}
