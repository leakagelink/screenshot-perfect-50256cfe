import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Bookmark,
  Crown,
  Flag,
  Gift,
  Grid3x3,
  MessageCircle,
  MoreHorizontal,
  LayoutGrid,
  Phone,
  Settings,
  ShieldCheck,
  StickyNote,
  Video,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";

import { CallButtons } from "@/components/call-buttons";
import { ConnectionsDialog } from "@/components/connections-dialog";
import { FollowButton } from "@/components/follow-button";
import { GiftSheet } from "@/components/gift-sheet";
import { EmptyState, GridSkeleton, ListSkeleton } from "@/components/page-parts";
import { PostCard } from "@/components/post-card";
import { ReportDialog } from "@/components/report-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { VideoGrid } from "@/components/video-grid";
import { useMe } from "@/hooks/use-me";
import { isStaff, savedQuery, userPostsQuery, userVideosQuery, type Profile } from "@/lib/api";
import { isActiveMember, recordProfileVisit, TIER_LABEL } from "@/lib/economy";
import { formatCount } from "@/lib/rules";

export function ProfileView({ profile, totalViews }: { profile: Profile; totalViews: number }) {
  const me = useMe();
  const isOwn = me.id === profile.id;
  const [reportOpen, setReportOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [connections, setConnections] = useState<"followers" | "following" | null>(null);
  const canGift = !isOwn && profile.is_creator && !profile.is_sample;
  const member = isActiveMember(profile);

  useEffect(() => {
    if (!isOwn) void recordProfileVisit(profile.id);
  }, [isOwn, profile.id]);
  const videos = useQuery(userVideosQuery(profile.id));
  const posts = useQuery(userPostsQuery(profile.id));
  const saved = useQuery({ ...savedQuery, enabled: isOwn });

  const stats: { label: string; value: number; list?: "followers" | "following" }[] = [
    { label: "Followers", value: profile.followers_count, list: "followers" },
    { label: "Following", value: profile.following_count, list: "following" },
    { label: "Views", value: totalViews },
  ];

  return (
    <div className="mx-auto w-full max-w-2xl pb-8">
      <div className="relative h-36 overflow-hidden bg-brand-gradient sm:h-44 md:rounded-b-3xl">
        {profile.cover_url ? (
          <img src={profile.cover_url} alt="" width={1200} height={400} className="size-full object-cover" />
        ) : null}
      </div>

      <div className="px-4">
        <div className="relative -mt-10 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
          <UserAvatar person={profile} className="size-24 border-4 border-background text-2xl" />
          <div className="flex flex-wrap justify-end gap-2 pb-1">
            {isOwn ? (
              <>
                {isStaff(me) ? (
                  <Button asChild variant="secondary" size="sm" className="rounded-full md:hidden">
                    <Link to="/admin">
                      <ShieldCheck /> Admin
                    </Link>
                  </Button>
                ) : null}
                {me.profile.is_creator ? (
                  <Button asChild variant="secondary" size="icon" className="size-8 rounded-full">
                    <Link to="/studio" aria-label="Creator Studio">
                      <BarChart3 />
                    </Link>
                  </Button>
                ) : null}
                <Button asChild variant="secondary" size="icon" className="size-8 rounded-full">
                  <Link to="/calls" aria-label="Calls">
                    <Phone />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="icon" className="size-8 rounded-full">
                  <Link to="/wallet" aria-label="Wallet">
                    <Wallet />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="icon" className="size-8 rounded-full">
                  <Link to="/more" aria-label="More">
                    <LayoutGrid />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="sm" className="rounded-full">
                  <Link to="/settings">
                    <Settings /> Edit profile
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <FollowButton profileId={profile.id} className="px-5" />
                {canGift ? (
                  <Button
                    variant="secondary"
                    size="icon"
                    className="size-8 rounded-full"
                    aria-label="Send a gift"
                    onClick={() => setGiftOpen(true)}
                  >
                    <Gift />
                  </Button>
                ) : null}
                {canGift ? (
                  <CallButtons creatorId={profile.id} creatorName={profile.display_name || `@${profile.username ?? "creator"}`} />
                ) : null}
                <Button asChild variant="secondary" size="sm" className="rounded-full">
                  <Link to="/chat">
                    <MessageCircle /> Message
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="icon" className="size-8 rounded-full" aria-label="More options">
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                      <Flag /> Report profile
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        </div>

        <div className="mt-3">
          <h1 className="flex items-center gap-1.5 text-xl font-bold">
            <span className="truncate">{profile.display_name || profile.username}</span>
            {profile.is_verified ? <VerifiedBadge className="size-5" /> : null}
            {member && profile.membership_tier ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-gradient px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                <Crown className="size-3" /> {TIER_LABEL[profile.membership_tier] ?? "Member"}
              </span>
            ) : null}
          </h1>
          <p className="text-sm text-muted-foreground">
            @{profile.username}
            {profile.is_creator && profile.creator_category ? ` · ${profile.creator_category} creator` : ""}
            {profile.is_sample ? " · Sample profile" : ""}
          </p>
          {profile.bio ? <p className="mt-2 text-sm whitespace-pre-wrap">{profile.bio}</p> : null}
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-3 text-center">
          {stats.map((stat) => {
            const list = stat.list;
            return (
              <div key={stat.label} className="relative rounded-xl transition-colors has-[button]:hover:bg-accent">
                <dd className="font-display text-lg font-bold">{formatCount(stat.value)}</dd>
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                {list ? (
                  <button
                    type="button"
                    className="absolute inset-0 cursor-pointer rounded-xl"
                    aria-label={`See ${stat.label.toLowerCase()}`}
                    onClick={() => setConnections(list)}
                  />
                ) : null}
              </div>
            );
          })}
        </dl>

        <Tabs defaultValue="videos" className="mt-5">
          <TabsList className="w-full">
            <TabsTrigger value="videos" className="flex-1 gap-1.5">
              <Grid3x3 className="size-4" /> Videos
            </TabsTrigger>
            <TabsTrigger value="posts" className="flex-1 gap-1.5">
              <StickyNote className="size-4" /> Posts
            </TabsTrigger>
            {isOwn ? (
              <TabsTrigger value="saved" className="flex-1 gap-1.5">
                <Bookmark className="size-4" /> Saved
              </TabsTrigger>
            ) : null}
          </TabsList>
          <TabsContent value="videos" className="mt-4">
            {videos.isPending ? (
              <GridSkeleton />
            ) : videos.data && videos.data.length > 0 ? (
              <VideoGrid videos={videos.data} />
            ) : (
              <EmptyState
                icon={Video}
                title="No videos yet"
                text={isOwn ? "Your videos will show up here once you upload one." : "This member hasn't shared a video yet."}
                action={
                  isOwn ? (
                    <Button asChild className="bg-brand-gradient">
                      <Link to="/create">Upload a video</Link>
                    </Button>
                  ) : undefined
                }
              />
            )}
          </TabsContent>
          <TabsContent value="posts" className="mt-4 space-y-3">
            {posts.isPending ? (
              <ListSkeleton rows={2} />
            ) : posts.data && posts.data.length > 0 ? (
              posts.data.map((post) => <PostCard key={post.id} post={post} />)
            ) : (
              <EmptyState
                icon={StickyNote}
                title="No posts yet"
                text={isOwn ? "Share a photo or a thought from the Create tab." : "This member hasn't posted yet."}
              />
            )}
          </TabsContent>
          {isOwn ? (
            <TabsContent value="saved" className="mt-4 space-y-4">
              {saved.isPending ? (
                <GridSkeleton items={3} />
              ) : saved.data && saved.data.videos.length + saved.data.posts.length > 0 ? (
                <>
                  {saved.data.videos.length > 0 ? <VideoGrid videos={saved.data.videos} /> : null}
                  {saved.data.posts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </>
              ) : (
                <EmptyState icon={Bookmark} title="Nothing saved" text="Tap the bookmark on a video or post to keep it here." />
              )}
            </TabsContent>
          ) : null}
        </Tabs>
      </div>

      <ConnectionsDialog
        profileId={profile.id}
        name={profile.display_name || `@${profile.username ?? "member"}`}
        list={connections}
        onListChange={setConnections}
      />
      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} targetType="user" targetId={profile.id} />
      {canGift ? (
        <GiftSheet
          open={giftOpen}
          onOpenChange={setGiftOpen}
          creatorId={profile.id}
          creatorName={profile.display_name || `@${profile.username ?? "creator"}`}
          videoId={null}
        />
      ) : null}
    </div>
  );
}
