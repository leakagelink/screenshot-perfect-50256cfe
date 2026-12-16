import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-2xl px-4 pt-5 pb-8", className)}>{children}</div>;
}

export function PageTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h1 className="truncate text-2xl font-bold">{title}</h1>
      {action}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Icon className="size-5" />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-24 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function GridSkeleton({ items = 6 }: { items?: number }) {
  return (
    <div className="grid grid-cols-3 gap-1" aria-busy="true" aria-label="Loading">
      {Array.from({ length: items }, (_, index) => (
        <Skeleton key={index} className="aspect-[9/16] w-full rounded-lg" />
      ))}
    </div>
  );
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Page>
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <h1 className="text-lg font-semibold">This didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Something went wrong."}
        </p>
        <Button
          className="mt-4"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
      </div>
    </Page>
  );
}

export function RouteNotFound({ what = "page" }: { what?: string }) {
  return (
    <Page>
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <h1 className="text-lg font-semibold">We couldn't find that {what}</h1>
        <p className="mt-2 text-sm text-muted-foreground">It may have been removed or the link is wrong.</p>
        <Button asChild className="mt-4">
          <Link to="/home">Back to Home</Link>
        </Button>
      </div>
    </Page>
  );
}
