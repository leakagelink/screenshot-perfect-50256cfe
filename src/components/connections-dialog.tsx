import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Users } from "lucide-react";

import { FollowButton } from "@/components/follow-button";
import { EmptyState, ListSkeleton } from "@/components/page-parts";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { connectionsQuery, CONNECTIONS_LIMIT } from "@/lib/api";
import { cn } from "@/lib/utils";

type List = "followers" | "following";

/** A member's followers and the people they follow, opened from the numbers on a profile. */
export function ConnectionsDialog({
  profileId,
  name,
  list,
  onListChange,
}: {
  profileId: string;
  name: string;
  list: List | null;
  onListChange: (list: List | null) => void;
}) {
  const shown: List = list ?? "followers";
  const { data, isPending, error } = useQuery({ ...connectionsQuery(profileId, shown), enabled: list !== null });

  return (
    <Dialog open={list !== null} onOpenChange={(open) => (open ? null : onListChange(null))}>
      <DialogContent className="max-h-[85dvh] grid-rows-[auto_auto_minmax(0,1fr)]">
        <DialogHeader>
          <DialogTitle className="truncate">{name}</DialogTitle>
          <DialogDescription>
            {shown === "followers" ? "People who follow this member." : "People this member follows."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 text-sm">
          {(["followers", "following"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={shown === item}
              onClick={() => onListChange(item)}
              className={cn(
                "cursor-pointer rounded-lg py-1.5 text-center capitalize",
                shown === item ? "bg-background font-semibold shadow-xs" : "text-muted-foreground",
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="-mx-2 overflow-y-auto px-2">
          {isPending ? <ListSkeleton rows={3} /> : null}
          {error ? <p className="text-sm text-destructive">{error.message}</p> : null}
          {data && data.length === 0 ? (
            <EmptyState
              icon={Users}
              title={shown === "followers" ? "No followers yet" : "Not following anyone yet"}
              text={shown === "followers" ? "Followers appear here as people follow this member." : "People this member follows appear here."}
            />
          ) : null}
          {data && data.length > 0 ? (
            <ul className="space-y-1">
              {data.map((person) => (
                <li key={person.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl p-2">
                  {person.username ? (
                    <Link
                      to="/u/$username"
                      params={{ username: person.username }}
                      onClick={() => onListChange(null)}
                      className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3"
                    >
                      <UserAvatar person={person} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1">
                          <span className="truncate text-sm font-semibold">{person.display_name || person.username}</span>
                          {person.is_verified ? <VerifiedBadge /> : null}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">@{person.username}</span>
                      </span>
                    </Link>
                  ) : (
                    <span className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                      <UserAvatar person={person} />
                      <span className="truncate text-sm font-semibold">{person.display_name || "Member"}</span>
                    </span>
                  )}
                  <FollowButton profileId={person.id} />
                </li>
              ))}
            </ul>
          ) : null}
          {data && data.length >= CONNECTIONS_LIMIT ? (
            <p className="mt-3 text-center text-xs text-muted-foreground">Showing the newest {CONNECTIONS_LIMIT}.</p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
