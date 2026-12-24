import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck, Smartphone } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BrandLockup } from "@/components/brand-mark";
import { GoogleButton } from "@/components/google-button";
import { LegalLinks } from "@/components/legal-page";
import { PhoneSignIn } from "@/components/phone-sign-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_BRAND } from "@/lib/brand";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: `Sign in — ${DEFAULT_BRAND}` },
      { name: "description", content: `Sign in or create your ${DEFAULT_BRAND} account.` },
      { property: "og:title", content: `Sign in — ${DEFAULT_BRAND}` },
      { property: "og:description", content: `Sign in or create your ${DEFAULT_BRAND} account.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot" | "phone";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Already signed in (or just returned from Google): go straight to the app.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/home", replace: true });
    });
  }, [navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/home", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/home", replace: true });
        else setNotice(`We sent a confirmation link to ${email}. Open it to finish creating your account.`);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice(`If an account exists for ${email}, a link to set a new password is on its way.`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      toast.error("Google sign-in didn't complete. Please try again.");
      setBusy(false);
      return;
    }
    if (result.redirected) return;
    await navigate({ to: "/home", replace: true });
  }

  const title = mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password";

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 size-[560px] -translate-x-1/2 rounded-full bg-brand-gradient opacity-25 blur-3xl"
      />
      <div className="relative w-full max-w-sm">
        <Link to="/" className="mb-8 flex justify-center">
          <BrandLockup />
        </Link>
        <div className="glass rounded-3xl p-6">
          {notice ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <MailCheck className="size-10 text-primary" />
              <h1 className="text-xl font-bold">Check your email</h1>
              <p className="text-sm text-muted-foreground">{notice}</p>
              <Button
                variant="secondary"
                className="mt-2 rounded-full"
                onClick={() => {
                  setNotice(null);
                  setMode("signin");
                }}
              >
                Back to sign in
              </Button>
            </div>
          ) : mode === "phone" ? (
            <PhoneSignIn onBack={() => setMode("signin")} />
          ) : (
            <>
              <h1 className="text-2xl font-bold">{title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "forgot"
                  ? "Enter your email and we'll send you a link."
                  : "Use your email or continue with Google."}
              </p>

              <form onSubmit={submit} className="mt-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-11"
                  />
                </div>
                {mode !== "forgot" ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      {mode === "signin" ? (
                        <button
                          type="button"
                          className="cursor-pointer text-xs font-medium text-primary hover:underline"
                          onClick={() => setMode("forgot")}
                        >
                          Forgot password?
                        </button>
                      ) : null}
                    </div>
                    <Input
                      id="password"
                      type="password"
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="h-11"
                    />
                    {mode === "signup" ? (
                      <p className="text-xs text-muted-foreground">At least 8 characters.</p>
                    ) : null}
                  </div>
                ) : null}
                <Button type="submit" disabled={busy} className="h-11 w-full rounded-full bg-brand-gradient text-base">
                  {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
                </Button>
              </form>

              {mode !== "forgot" ? (
                <>
                  <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    or
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <GoogleButton onClick={() => void google()} disabled={busy} />
                  <Button
                    type="button"
                    variant="secondary"
                    className="mt-3 h-11 w-full rounded-full"
                    disabled={busy}
                    onClick={() => setMode("phone")}
                  >
                    <Smartphone /> Continue with phone number
                  </Button>
                </>
              ) : null}

              <p className="mt-6 text-center text-sm text-muted-foreground">
                {mode === "signin" ? "New here? " : "Already have an account? "}
                <button
                  type="button"
                  className="cursor-pointer font-semibold text-primary hover:underline"
                  onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
                >
                  {mode === "signin" ? "Create an account" : "Sign in"}
                </button>
              </p>
            </>
          )}
        </div>
        <p className="mt-5 text-center text-xs text-muted-foreground">By continuing you agree to our policies.</p>
        <LegalLinks className="mt-2 justify-center" />
      </div>
    </div>
  );
}
