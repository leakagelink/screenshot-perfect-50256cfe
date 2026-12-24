import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Bookmark,
  Columns2,
  Flag,
  Gift,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Play,
  Plus,
  Share2,
  Trash2,
  Volume2,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { CommentsSheet } from "@/components/comments-sheet";
import { GiftSheet } from "@/components/gift-sheet";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { shareLink, useEngagement } from "@/components/engagement";
import { useFollow } from "@/components/follow-button";
import { RemixSheet } from "@/components/remix-sheet";
import { ReportDialog } from "@/components/report-dialog";
import { RichText } from "@/components/rich-text";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { useMe } from "@/hooks/use-me";
import { deleteVideo, recordView, type FeedVideo } from "@/lib/api";
import { formatCount } from "@/lib/rules";
import { cn } from "@/lib/utils";

/** Full-height, snap-scrolling video feed. Only the video on screen plays; its neighbours preload. */
export function VideoFeed({ videos, onNearEnd }: { videos: FeedVideo[]; onNearEnd?: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset["index"]);
          if (!Number.isNaN(index)) setActive(index);
        }
      },
      { root, threshold: 0.6 },
    );
    root.querySelectorAll("[data-index]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [videos.length]);

  useEffect(() => {
    if (active >= videos.length - 2) onNearEnd?.();
  }, [active, videos.length, onNearEnd]);

  return (
    <div
      ref={containerRef}
      className="no-scrollbar h-full snap-y snap-mandatory overflow-y-scroll overscroll-contain bg-stage"
    >
      {videos.map((video, index) => (
        <div key={video.id} data-index={index} className="flex h-full snap-start snap-always justify-center md:py-3">
          <VideoSlide
            video={video}
            active={index === active}
            near={Math.abs(index - active) <= 1}
            muted={muted}
            onToggleMuted={() => setMuted((value) => !value)}
          />
        </div>
      ))}
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  count,
  onClick,
  iconClassName,
}: {
  icon: LucideIcon;
  label: string;
  count?: number;
  onClick: () => void;
  iconClassName?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex cursor-pointer flex-col items-center gap-1 text-on-media"
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-scrim backdrop-blur-md transition-transform active:scale-90">
        <Icon className={cn("size-5", iconClassName)} />
      </span>
      {count !== undefined ? <span className="text-xs font-semibold drop-shadow">{formatCount(count)}</span> : null}
    </button>
  );
}

function VideoSlide({
  video,
  active,
  near,
  muted,
  onToggleMuted,
}: {
  video: FeedVideo;
  active: boolean;
  near: boolean;
  muted: boolean;
  onToggleMuted: () => void;
}) {
  const me = useMe();
  const queryClient = useQueryClient();
  const videoRef = useRef<HTMLVideoElement>(null);
  const watch = useRef({ seconds: 0, last: 0, completed: false });
  const [paused, setPaused] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [remixOpen, setRemixOpen] = useState(false);
  const [commentCount, setCommentCount] = useState(video.comments_count);
  const engagement = useEngagement(
    { videoId: video.id },
    { liked: video.liked, saved: video.saved, likes: video.likes_count },
  );
  const follow = useFollow(video.author.id);
  const isOwn = video.user_id === me.id;
  const canGift = !isOwn && video.author.is_creator && !video.is_sample;

  // Play only while on screen; when the video leaves, report the watch time once.
  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    if (active && !paused) {
      void element.play().catch(() => setPaused(true));
    } else {
      element.pause();
    }
  }, [active, paused, near]);

  useEffect(() => {
    if (!active) return;
    const state = watch.current;
    return () => {
      // A view counts after two seconds of real playback; the database ignores the creator's own views.
      if (state.seconds >= 2) void recordView(video.id, state.seconds, state.completed);
      state.seconds = 0;
      state.completed = false;
      setPaused(false);
      const element = videoRef.current;
      if (element) element.currentTime = 0;
    };
  }, [active, video.id]);

  const remove = useMutation({
    mutationFn: () => deleteVideo(video.id),
    onSuccess: () => {
      toast.success("Video deleted");
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      void queryClient.invalidateQueries({ queryKey: ["videos"] });
      void queryClient.invalidateQueries({ queryKey: ["video", video.id] });
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <article className="relative h-full w-full max-w-[460px] overflow-hidden bg-stage md:rounded-3xl md:border md:border-border">
      <video
        ref={videoRef}
        {...(near ? { src: video.video_url } : {})}
        {...(video.thumbnail_url ? { poster: video.thumbnail_url } : {})}
        loop
        playsInline
        muted={muted}
        preload={active ? "auto" : "metadata"}
        className="size-full cursor-pointer object-cover"
        onClick={() => setPaused((value) => !value)}
        onTimeUpdate={(event) => {
          const now = event.currentTarget.currentTime;
          const state = watch.current;
          const delta = now - state.last;
          if (delta > 0 && delta < 1) state.seconds += delta;
          if (delta < -1) state.completed = true;
          state.last = now;
        }}
      />

      {paused ? (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-scrim text-on-media backdrop-blur-md">
            <Play className="size-7 fill-current" />
          </span>
        </span>
      ) : null}

      <button
        type="button"
        aria-label={muted ? "Turn sound on" : "Turn sound off"}
        onClick={onToggleMuted}
        className="absolute top-16 right-3 flex size-10 cursor-pointer items-center justify-center rounded-full bg-scrim text-on-media backdrop-blur-md"
      >
        {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
      </button>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-linear-to-t from-scrim to-transparent" />

      <div className="absolute right-3 bottom-5 flex flex-col items-center gap-4">
        <div className="relative mb-1">
          {video.author.username ? (
            <Link to="/u/$username" params={{ username: video.author.username }} aria-label="Open creator profile">
              <UserAvatar person={video.author} className="size-12 border-2 border-on-media" />
            </Link>
          ) : (
            <UserAvatar person={video.author} className="size-12 border-2 border-on-media" />
          )}
          {!follow.isSelf && !follow.isFollowing ? (
            <button
              type="button"
              aria-label={`Follow ${video.author.display_name}`}
              disabled={follow.pending}
              onClick={follow.toggle}
              className="absolute -bottom-2 left-1/2 flex size-5 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full bg-brand-gradient text-primary-foreground"
            >
              <Plus className="size-3.5" />
            </button>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={engagement.liked ? "Unlike" : "Like"}
          aria-pressed={engagement.liked}
          onClick={engagement.toggleLike}
          className="flex cursor-pointer flex-col items-center gap-1 text-on-media"
        >
          <motion.span
            animate={{ scale: engagement.liked ? [1, 1.3, 1] : 1 }}
            transition={{ duration: 0.3 }}
            className="flex size-11 items-center justify-center rounded-full bg-scrim backdrop-blur-md"
          >
            <Heart className={cn("size-5", engagement.liked && "fill-like text-like")} />
          </motion.span>
          <span className="text-xs font-semibold drop-shadow">{formatCount(engagement.likes)}</span>
        </button>
        <ActionButton icon={MessageCircle} label="Comments" count={commentCount} onClick={() => setCommentsOpen(true)} />
        {canGift ? <ActionButton icon={Gift} label="Send a gift" onClick={() => setGiftOpen(true)} /> : null}
        <ActionButton
          icon={Bookmark}
          label={engagement.saved ? "Remove from saved" : "Save"}
          onClick={engagement.toggleSave}
          iconClassName={engagement.saved ? "fill-current" : ""}
        />
        <ActionButton
          icon={Share2}
          label="Share"
          onClick={() => void shareLink(`/v/${video.id}`, video.caption || "Video")}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="More options"
              className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-scrim text-on-media backdrop-blur-md"
            >
              <MoreHorizontal className="size-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {isOwn ? (
              <DropdownMenuItem className="text-destructive" onSelect={() => setDeleteOpen(true)}>
                <Trash2 /> Delete video
              </DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuItem onSelect={() => setRemixOpen(true)}>
                  <Columns2 /> Duet or remix
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                  <Flag /> Report video
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="absolute bottom-5 left-4 right-20 text-on-media">
        <div className="flex items-center gap-1.5">
          {video.author.username ? (
            <Link
              to="/u/$username"
              params={{ username: video.author.username }}
              className="truncate font-semibold drop-shadow hover:underline"
            >
              @{video.author.username}
            </Link>
          ) : null}
          {video.author.is_verified ? <VerifiedBadge className="text-on-media" /> : null}
          {video.is_sample ? (
            <span className="shrink-0 rounded-full bg-scrim px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
              Sample
            </span>
          ) : null}
        </div>
        {video.caption ? (
          <RichText
            text={video.caption}
            className="mt-1.5 line-clamp-3 text-sm drop-shadow"
            linkClassName="text-on-media"
          />
        ) : null}
        <div className="mt-2 flex items-center gap-3 text-xs opacity-90">
          {video.music_title ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <Music2 className="size-3.5 shrink-0" />
              <span className="truncate">{video.music_title}</span>
            </span>
          ) : null}
          <span className="shrink-0">{formatCount(video.views_count)} views</span>
        </div>
      </div>

      <CommentsSheet
        target={{ videoId: video.id }}
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
        onCountChange={(delta) => setCommentCount((count) => Math.max(0, count + delta))}
      />
      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} targetType="video" targetId={video.id} />
      <RemixSheet
        open={remixOpen}
        onOpenChange={setRemixOpen}
        creatorName={video.author.display_name || `@${video.author.username ?? "creator"}`}
      />
      {canGift ? (
        <GiftSheet
          open={giftOpen}
          onOpenChange={setGiftOpen}
          creatorId={video.author.id}
          creatorName={video.author.display_name || `@${video.author.username ?? "creator"}`}
          videoId={video.id}
        />
      ) : null}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this video?"
        description="It will be removed for everyone, along with its likes and comments. This can't be undone."
        confirmLabel="Delete"
        onConfirm={() => remove.mutate()}
      />
    </article>
  );
}
