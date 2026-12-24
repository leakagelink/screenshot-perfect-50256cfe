import { Link } from "@tanstack/react-router";
import { BellRing, LifeBuoy } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { LegalLinks } from "@/components/legal-page";
import { PreviewNotice } from "@/components/preview-notice";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import { PREVIEW_BLOCKED, PREVIEW_FAQ } from "@/lib/preview-data";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

function ToggleRow({ id, label, text, defaultOn }: { id: string; label: string; text?: string; defaultOn: boolean }) {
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

function ChoiceRow({ id, label, options }: { id: string; label: string; options: readonly string[] }) {
  const [value, setValue] = useState(options[0] ?? "");
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger id={id} className="w-40">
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
    </li>
  );
}

const ALERTS = [
  { id: "likes", label: "Likes", on: true },
  { id: "comments", label: "Comments and replies", on: true },
  { id: "followers", label: "New followers", on: true },
  { id: "gifts", label: "Gifts", on: true },
  { id: "calls", label: "Incoming and missed calls", on: true },
  { id: "messages", label: "Messages and message requests", on: true },
  { id: "rewards", label: "Missions, streaks and rewards", on: false },
  { id: "email", label: "Email updates", text: "Occasional news and tips by email.", on: false },
];

const AUDIENCE = ["Everyone", "People I follow", "No one"] as const;
const TOPICS = ["My account", "Coins and payments", "Calls", "Creator earnings", "Report a problem"] as const;

/** Notification, privacy, blocked people and help sections of Settings. Choices here are not saved yet. */
export function SettingsExtras() {
  const [blocked, setBlocked] = useState(PREVIEW_BLOCKED);
  const [pushOn, setPushOn] = useState(false);
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [message, setMessage] = useState("");

  return (
    <>
      <PreviewNotice text="Sample preview: the notification, privacy, blocked people and help sections below are examples. Changes you make in them are not saved yet." />

      <Card title="Notifications">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl bg-accent/60 p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
          <BellRing className="size-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{pushOn ? "Alerts are on for this device" : "Get alerts on this device"}</p>
            <p className="text-xs text-muted-foreground">Calls, gifts and messages even when the app is closed.</p>
          </div>
          <Button
            size="sm"
            variant={pushOn ? "secondary" : "default"}
            className="col-span-2 rounded-full sm:col-span-1"
            onClick={() => {
              setPushOn((on) => !on);
              toast("Sample only", { description: "Alerts on your device aren't switched on yet." });
            }}
          >
            {pushOn ? "Turn off" : "Allow notifications"}
          </Button>
        </div>
        <ul className="mt-2 divide-y divide-border">
          {ALERTS.map((item) => (
            <ToggleRow key={item.id} id={`alert-${item.id}`} label={item.label} defaultOn={item.on} {...(item.text ? { text: item.text } : {})} />
          ))}
        </ul>
      </Card>

      <Card title="Privacy">
        <ul className="divide-y divide-border">
          <ToggleRow id="privacy-private" label="Private account" text="Only followers you approve can see your videos and posts." defaultOn={false} />
          <ChoiceRow id="privacy-messages" label="Who can message me" options={AUDIENCE} />
          <ChoiceRow id="privacy-comments" label="Who can comment" options={AUDIENCE} />
          <ChoiceRow id="privacy-duets" label="Who can duet or remix" options={AUDIENCE} />
          <ToggleRow id="privacy-online" label="Show when I'm online" defaultOn />
          <ToggleRow id="privacy-suggest" label="Suggest my profile to others" defaultOn />
        </ul>
      </Card>

      <Card title="Blocked people">
        {blocked.length === 0 ? (
          <p className="text-sm text-muted-foreground">You haven't blocked anyone.</p>
        ) : (
          <ul className="space-y-2">
            {blocked.map((person) => (
              <li key={person.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                <UserAvatar person={person} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{person.display_name}</span>
                  <span className="block truncate text-xs text-muted-foreground">@{person.username}</span>
                </span>
                <Button size="sm" variant="secondary" className="rounded-full" onClick={() => setBlocked((list) => list.filter((item) => item.id !== person.id))}>
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          People you block from calling you are managed on the{" "}
          <Link to="/calls" className="font-medium text-primary hover:underline">
            Calls
          </Link>{" "}
          page.
        </p>
      </Card>

      <Card title="Help and support">
        <Accordion type="single" collapsible>
          {PREVIEW_FAQ.map((item) => (
            <AccordionItem key={item.q} value={item.q}>
              <AccordionTrigger className="text-left text-sm">{item.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <form
          className="mt-5 space-y-3"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            setMessage("");
            toast("Sample only", { description: "Your message was not sent. Support requests aren't switched on yet." });
          }}
        >
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <LifeBuoy className="size-4 text-primary" /> Contact support
          </h3>
          <div className="space-y-2">
            <Label htmlFor="support-topic">Topic</Label>
            <Select value={topic} onValueChange={setTopic}>
              <SelectTrigger id="support-topic">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TOPICS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="support-message">How can we help?</Label>
            <Textarea id="support-message" rows={3} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} />
          </div>
          <Button type="submit" disabled={!message.trim()} className="rounded-full">
            Send message
          </Button>
        </form>
        <LegalLinks className="mt-5 border-t border-border pt-4" />
      </Card>
    </>
  );
}
