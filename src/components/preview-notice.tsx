import { Link } from "@tanstack/react-router";
import { Info } from "lucide-react";
import type { ReactNode } from "react";

import type { PreviewPerson } from "@/lib/preview-data";

/** Shown on every screen that runs on sample content instead of saved data. */
export function PreviewNotice({ text }: { text?: string }) {
  return (
    <p
      role="note"
      className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 rounded-xl border border-border bg-accent/50 px-3 py-2 text-xs text-accent-foreground"
    >
      <Info className="mt-0.5 size-3.5 shrink-0" />
      <span>{text ?? "Sample preview: this screen shows example content, and nothing you do here is saved yet."}</span>
    </p>
  );
}

/** Links to a profile only for sample people who have one, so example names never lead to a missing page. */
export function PersonLink({ person, className, children }: { person: PreviewPerson; className?: string; children: ReactNode }) {
  return person.has_profile ? (
    <Link to="/u/$username" params={{ username: person.username }} className={className}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  );
}
