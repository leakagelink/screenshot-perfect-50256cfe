import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Handshake, Plus, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState, Page, PageTitle } from "@/components/page-parts";
import { PreviewNotice } from "@/components/preview-notice";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { pageMeta } from "@/lib/head";
import { COLLAB_TYPES, PREVIEW_COLLABS, type CollabType, type PreviewCollab } from "@/lib/preview-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/collabs")({
  validateSearch: (search: Record<string, unknown>): { type?: CollabType } => {
    const type = COLLAB_TYPES.find((item) => item === search["type"]);
    return type ? { type } : {};
  },
  head: () => pageMeta("Collabs", "Find creators to duet with, brand deals, shoutout swaps and series partners."),
  component: Collabs,
});

function Collabs() {
  const { type } = Route.useSearch();
  const [applied, setApplied] = useState<string[]>([]);
  const [applyTo, setApplyTo] = useState<PreviewCollab | null>(null);
  const [postOpen, setPostOpen] = useState(false);
  const shown = type ? PREVIEW_COLLABS.filter((item) => item.type === type) : PREVIEW_COLLABS;

  return (
    <Page>
      <PageTitle
        title="Collabs"
        action={
          <Button size="sm" className="rounded-full bg-brand-gradient" onClick={() => setPostOpen(true)}>
            <Plus /> Post a collab
          </Button>
        }
      />
      <PreviewNotice text="Sample preview: these collab listings are examples. Applications and new listings are not sent or saved yet." />

      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto text-sm">
        <Link
          to="."
          from={Route.fullPath}
          search={{}}
          className={cn("shrink-0 rounded-full px-4 py-1.5", type ? "bg-secondary text-secondary-foreground" : "bg-primary font-semibold text-primary-foreground")}
        >
          All
        </Link>
        {COLLAB_TYPES.map((item) => (
          <Link
            key={item}
            to="."
            from={Route.fullPath}
            search={{ type: item }}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5",
              type === item ? "bg-primary font-semibold text-primary-foreground" : "bg-secondary text-secondary-foreground",
            )}
          >
            {item}
          </Link>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Handshake} title="Nothing here yet" text="No open collabs of this kind right now." />
      ) : (
        <ul className="space-y-3">
          {shown.map((item) => {
            const done = applied.includes(item.id);
            return (
              <li key={item.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                  <UserAvatar person={item.person} />
                  <Link to="/u/$username" params={{ username: item.person.username }} className="min-w-0 hover:underline">
                    <span className="flex items-center gap-1">
                      <span className="truncate text-sm font-semibold">{item.person.display_name}</span>
                      {item.person.is_verified ? <VerifiedBadge /> : null}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">@{item.person.username}</span>
                  </Link>
                  <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">{item.type}</span>
                </div>
                <h2 className="mt-3 font-semibold">{item.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  {item.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-secondary px-2 py-0.5 text-secondary-foreground">
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="min-w-0 space-y-0.5 text-xs text-muted-foreground">
                    <p className="flex items-center gap-1.5">
                      <Users className="size-3.5 shrink-0" /> {item.applicants + (done ? 1 : 0)} applied
                      {item.budget ? <span className="truncate font-semibold text-foreground">· {item.budget}</span> : null}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="size-3.5 shrink-0" /> {item.closes}
                    </p>
                  </div>
                  <Button size="sm" className="rounded-full" variant={done ? "secondary" : "default"} disabled={done} onClick={() => setApplyTo(item)}>
                    {done ? "Applied" : "Apply"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={applyTo !== null} onOpenChange={(open) => (open ? null : setApplyTo(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply to collab</DialogTitle>
            <DialogDescription>{applyTo?.title}</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              if (applyTo) setApplied((list) => [...list, applyTo.id]);
              setApplyTo(null);
              toast("Sample only", { description: "Your application was not sent. Collabs aren't switched on yet." });
            }}
          >
            <Label htmlFor="pitch">Why are you a good fit?</Label>
            <Textarea id="pitch" required maxLength={500} rows={4} className="mt-2" placeholder="Share your style, audience and a link to similar work." />
            <DialogFooter className="mt-4">
              <Button type="submit" className="bg-brand-gradient">
                Send application
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={postOpen} onOpenChange={setPostOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Post a collab</DialogTitle>
            <DialogDescription>Tell creators what you're looking for.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              setPostOpen(false);
              toast("Sample only", { description: "Your listing was not published. Collabs aren't switched on yet." });
            }}
          >
            <div>
              <Label htmlFor="collab-title">Title</Label>
              <Input id="collab-title" required maxLength={80} className="mt-2" placeholder="Duet partner for a dance series" />
            </div>
            <div>
              <Label htmlFor="collab-text">Details</Label>
              <Textarea id="collab-text" required maxLength={500} rows={4} className="mt-2" />
            </div>
            <div>
              <Label htmlFor="collab-budget">Budget (optional)</Label>
              <Input id="collab-budget" maxLength={40} className="mt-2" placeholder="500 coins, revenue split…" />
            </div>
            <DialogFooter>
              <Button type="submit" className="bg-brand-gradient">
                Publish listing
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Page>
  );
}
