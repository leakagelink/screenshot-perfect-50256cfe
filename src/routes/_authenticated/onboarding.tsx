import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BrandLockup } from "@/components/brand-mark";
import { ImagePicker, InterestChips } from "@/components/image-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSignOut } from "@/hooks/use-sign-out";
import { completeOnboarding, meQuery, settingsQuery } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";
import { fileExtension, uploadMedia } from "@/lib/media";
import { INTERESTS, isOldEnough, isValidUsername } from "@/lib/rules";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: `Set up your profile — ${DEFAULT_BRAND}` },
      { name: "description", content: "Choose your username and tell us what you like." },
      { property: "og:title", content: `Set up your profile — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Choose your username and tell us what you like." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me.profile?.onboarded) throw redirect({ to: "/home" });
  },
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  const { data: me } = useQuery(meQuery);
  const { data: settings } = useQuery(settingsQuery);
  const minAge = settings?.minAge ?? 13;

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState(me?.profile?.display_name ?? "");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bio, setBio] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (!me) throw new Error("Please sign in again.");
      const avatarUrl = avatar ? await uploadMedia(avatar, me.id, "avatars", fileExtension(avatar)) : null;
      await completeOnboarding({ username, displayName, bio, interests, dateOfBirth, avatarUrl });
    },
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: meQuery.queryKey });
      toast.success("You're all set");
      await navigate({ to: "/home", replace: true });
    },
    onError: (failure) => setError(failure.message),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!isValidUsername(username)) {
      setError("Username must be 3-24 characters using letters, numbers, dots or underscores.");
      return;
    }
    if (!isOldEnough(dateOfBirth, minAge)) {
      setError(`You must be at least ${minAge} years old to join.`);
      return;
    }
    save.mutate();
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <BrandLockup />
        <Button variant="ghost" size="sm" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
      <h1 className="text-3xl font-bold">Set up your profile</h1>
      <p className="mt-2 text-muted-foreground">This is how other people will find and recognise you.</p>

      <form onSubmit={submit} className="mt-8 space-y-6">
        <div className="flex items-center gap-4">
          <ImagePicker label="Add photo" current={me?.profile?.avatar_url ?? null} shape="avatar" onPick={setAvatar} />
          <p className="text-sm text-muted-foreground">A profile photo is optional. You can add one later.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            required
            autoCapitalize="none"
            autoComplete="username"
            placeholder="yourname"
            value={username}
            maxLength={24}
            onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/\s/g, ""))}
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">3-24 characters: letters, numbers, dots or underscores.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="display-name">Display name</Label>
          <Input
            id="display-name"
            value={displayName}
            maxLength={60}
            onChange={(event) => setDisplayName(event.target.value)}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="date-of-birth">Date of birth</Label>
          <Input
            id="date-of-birth"
            type="date"
            required
            value={dateOfBirth}
            onChange={(event) => setDateOfBirth(event.target.value)}
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">
            You must be at least {minAge}. Your date of birth is never shown to others.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea id="bio" value={bio} maxLength={300} rows={3} onChange={(event) => setBio(event.target.value)} />
        </div>

        <div className="space-y-3">
          <Label>What are you into? (up to 5)</Label>
          <InterestChips options={INTERESTS} value={interests} onChange={setInterests} />
        </div>

        {error ? (
          <p role="alert" className="rounded-xl bg-destructive/15 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={save.isPending} className="h-12 w-full rounded-full bg-brand-gradient text-base">
          {save.isPending ? "Saving…" : "Finish"}
        </Button>
      </form>
    </div>
  );
}
