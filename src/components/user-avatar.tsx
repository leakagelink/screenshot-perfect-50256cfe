import { BadgeCheck } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

type Person = { display_name: string; username: string | null; avatar_url: string | null };

export function UserAvatar({ person, className }: { person: Person; className?: string }) {
  const label = person.display_name || person.username || "Member";
  return (
    <Avatar className={cn("size-10 shrink-0 border border-border", className)}>
      {person.avatar_url ? <AvatarImage src={person.avatar_url} alt="" className="object-cover" /> : null}
      <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">
        {label.slice(0, 1).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}

export function VerifiedBadge({ className }: { className?: string }) {
  return (
    <BadgeCheck className={cn("inline size-4 shrink-0 text-primary", className)} aria-label="Verified" />
  );
}
