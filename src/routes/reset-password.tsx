import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BrandLockup } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_BRAND } from "@/lib/brand";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: `Set a new password — ${DEFAULT_BRAND}` },
      { name: "description", content: `Choose a new password for your ${DEFAULT_BRAND} account.` },
      { property: "og:title", content: `Set a new password — ${DEFAULT_BRAND}` },
      { property: "og:description", content: `Choose a new password for your ${DEFAULT_BRAND} account.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  // The emailed link carries type=recovery; the client turns it into a short recovery session.
  useEffect(() => {
    const fromLink = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (fromLink && session)) setState("ready");
    });
    void supabase.auth.getSession().then(({ data: current }) => {
      setState((value) => (value === "ready" ? value : current.session ? "ready" : fromLink ? "checking" : "invalid"));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      toast.error("The two passwords don't match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    await navigate({ to: "/home", replace: true });
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex justify-center">
          <BrandLockup />
        </Link>
        <div className="glass rounded-3xl p-6">
          <h1 className="text-2xl font-bold">Set a new password</h1>
          {state === "invalid" ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                This link has expired or was already used. Request a new one from the sign-in page.
              </p>
              <Button asChild className="mt-5 w-full rounded-full">
                <Link to="/auth">Back to sign in</Link>
              </Button>
            </>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Repeat new password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  className="h-11"
                />
              </div>
              <Button
                type="submit"
                disabled={busy || state !== "ready"}
                className="h-11 w-full rounded-full bg-brand-gradient text-base"
              >
                {busy ? "Saving…" : state === "checking" ? "Checking link…" : "Save password"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
