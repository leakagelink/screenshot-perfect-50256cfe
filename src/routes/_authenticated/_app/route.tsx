import { createFileRoute, isRedirect, Outlet, redirect } from "@tanstack/react-router";
import { Ban } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { useSignOut } from "@/hooks/use-sign-out";
import { meQuery } from "@/lib/api";

// The app shell: members reach it only after finishing onboarding.
export const Route = createFileRoute("/_authenticated/_app")({
  beforeLoad: async ({ context }) => {
    try {
      const me = await context.queryClient.ensureQueryData(meQuery);
      if (!me.profile?.onboarded) throw redirect({ to: "/onboarding" });
    } catch (error) {
      if (isRedirect(error)) throw error;
      throw redirect({ to: "/auth" });
    }
  },
  pendingComponent: () => (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true" aria-label="Loading">
      <span className="size-10 animate-pulse rounded-2xl bg-brand-gradient" />
    </div>
  ),
  component: AppLayout,
});

function AppLayout() {
  const me = useMe();
  const signOut = useSignOut();

  if (me.profile.status === "banned") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <Ban className="size-12 text-destructive" />
        <h1 className="text-2xl font-bold">This account has been banned</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Your account broke our community rules and can no longer be used.
        </p>
        <Button variant="secondary" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
    );
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
