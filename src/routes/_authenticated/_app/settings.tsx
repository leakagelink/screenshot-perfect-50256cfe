import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Clock, LogOut, Moon, Sparkles, Sun, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ImagePicker, InterestChips } from "@/components/image-picker";
import { Page, PageTitle } from "@/components/page-parts";
import { SettingsExtras } from "@/components/settings-extras";
import { useTheme } from "@/components/theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useMe } from "@/hooks/use-me";
import { useSignOut } from "@/hooks/use-sign-out";
import { supabase } from "@/integrations/supabase/client";
import { deleteMyAccount } from "@/lib/account.functions";
import { meQuery, requestCreator, updateProfile } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";
import { fileExtension, uploadMedia } from "@/lib/media";
import { INTERESTS } from "@/lib/rules";

export const Route = createFileRoute("/_authenticated/_app/settings")({
  head: () => ({
    meta: [
      { title: `Settings — ${DEFAULT_BRAND}` },
      { name: "description", content: "Edit your profile, appearance and account." },
      { property: "og:title", content: `Settings — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Edit your profile, appearance and account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Settings() {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const { theme, setTheme } = useTheme();
  const removeAccount = useServerFn(deleteMyAccount);

  const [displayName, setDisplayName] = useState(me.profile.display_name);
  const [bio, setBio] = useState(me.profile.bio);
  const [interests, setInterests] = useState(me.profile.interests);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [category, setCategory] = useState<string>(me.profile.creator_category ?? INTERESTS[0]);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const refreshMe = () => {
    void queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
  };

  const save = useMutation({
    mutationFn: async () => {
      const avatarUrl = avatar ? await uploadMedia(avatar, me.id, "avatars", fileExtension(avatar)) : null;
      const coverUrl = cover ? await uploadMedia(cover, me.id, "covers", fileExtension(cover)) : null;
      await updateProfile({
        display_name: displayName.trim(),
        bio: bio.trim(),
        interests,
        ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
        ...(coverUrl ? { cover_url: coverUrl } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Profile saved");
      setAvatar(null);
      setCover(null);
      refreshMe();
    },
    onError: (error) => toast.error(error.message),
  });

  const apply = useMutation({
    mutationFn: () => requestCreator(category),
    onSuccess: () => {
      toast.success("Request sent. An admin will review it.");
      refreshMe();
    },
    onError: (error) => toast.error(error.message),
  });

  const destroy = useMutation({
    mutationFn: () => removeAccount(),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      toast.success("Your account was deleted");
      await navigate({ to: "/", replace: true });
    },
    onError: () => toast.error("We couldn't delete your account. Please try again."),
  });

  const creatorStatus = me.profile.creator_status;

  return (
    <Page className="space-y-5">
      <PageTitle title="Settings" />

      <Card title="Profile">
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            save.mutate();
          }}
          className="space-y-5"
        >
          <ImagePicker label="Change cover" current={me.profile.cover_url} shape="cover" onPick={setCover} />
          <div className="flex items-center gap-4">
            <ImagePicker label="Change" current={me.profile.avatar_url} shape="avatar" onPick={setAvatar} />
            <div className="min-w-0 text-sm text-muted-foreground">
              <p className="truncate font-semibold text-foreground">@{me.profile.username}</p>
              <p className="truncate">{me.email}</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-name">Display name</Label>
            <Input
              id="settings-name"
              value={displayName}
              maxLength={60}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-bio">Bio</Label>
            <Textarea
              id="settings-bio"
              value={bio}
              maxLength={300}
              rows={3}
              onChange={(event) => setBio(event.target.value)}
            />
          </div>
          <div className="space-y-3">
            <Label>Interests (up to 5)</Label>
            <InterestChips options={INTERESTS} value={interests} onChange={setInterests} />
          </div>
          <Button type="submit" disabled={save.isPending} className="rounded-full bg-brand-gradient px-6">
            {save.isPending ? "Saving…" : "Save profile"}
          </Button>
        </form>
      </Card>

      <Card title="Creator status">
        {creatorStatus === "approved" ? (
          <p className="flex items-center gap-2 text-sm">
            <BadgeCheck className="size-5 text-success" /> You're an approved {me.profile.creator_category} creator.
          </p>
        ) : creatorStatus === "pending" ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-5" /> Your creator request is waiting for an admin to review it.
          </p>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {creatorStatus === "rejected"
                ? "Your last request wasn't approved. You can apply again."
                : "Creators get a creator label on their profile and appear in creator discovery. Approved creators also get Creator Studio, gifts from fans and earnings."}
            </p>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
              <div className="space-y-2">
                <Label htmlFor="creator-category">Your category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="creator-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INTERESTS.map((interest) => (
                      <SelectItem key={interest} value={interest}>
                        {interest}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button disabled={apply.isPending} onClick={() => apply.mutate()} className="rounded-full">
                <Sparkles /> Apply
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Card title="Appearance">
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={theme === "dark" ? "default" : "secondary"}
            aria-pressed={theme === "dark"}
            onClick={() => setTheme("dark")}
          >
            <Moon /> Dark
          </Button>
          <Button
            variant={theme === "light" ? "default" : "secondary"}
            aria-pressed={theme === "light"}
            onClick={() => setTheme("light")}
          >
            <Sun /> Light
          </Button>
        </div>
      </Card>

      <SettingsExtras />

      <Card title="Account">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => void signOut()}>
            <LogOut /> Sign out
          </Button>
          <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 /> Delete account
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setConfirmText("");
        }}
        title="Delete your account?"
        description="Your profile, videos, posts, comments, likes and follows will be removed for good. This can't be undone."
        confirmLabel={destroy.isPending ? "Deleting…" : "Delete my account"}
        onConfirm={() => {
          if (confirmText.trim().toUpperCase() !== "DELETE") {
            toast.error("Type DELETE to confirm.");
            return;
          }
          destroy.mutate();
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="confirm-delete">Type DELETE to confirm</Label>
          <Input id="confirm-delete" value={confirmText} onChange={(event) => setConfirmText(event.target.value)} />
        </div>
      </ConfirmDialog>
    </Page>
  );
}
