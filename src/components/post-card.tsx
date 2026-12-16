import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bookmark, Flag, Heart, MessageCircle, MoreHorizontal, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CommentsSheet } from "@/components/comments-sheet";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { shareLink, useEngagement } from "@/components/engagement";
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
import { deletePost, type FeedPost } from "@/lib/api";
import { formatCount, timeAgo } from "@/lib/rules";
import { cn } from "@/lib/utils";

export function PostCard({ post }: { post: FeedPost }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [commentCount, setCommentCount] = useState(post.comments_count);
  const engagement = useEngagement(
    { postId: post.id },
    { liked: post.liked, saved: post.saved, likes: post.likes_count },
  );

  const remove = useMutation({
    mutationFn: () => deletePost(post.id),
    onSuccess: () => {
      toast.success("Post deleted");
      return queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const actionClass =
    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

  return (
    <article className="rounded-2xl border border-border bg-card p-4">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <UserAvatar person={post.author} />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {post.author.username ? (
              <Link
                to="/u/$username"
                params={{ username: post.author.username }}
                className="truncate font-semibold hover:underline"
              >
                {post.author.display_name || post.author.username}
              </Link>
            ) : (
              <span className="truncate font-semibold">Member</span>
            )}
            {post.author.is_verified ? <VerifiedBadge /> : null}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            @{post.author.username} · {timeAgo(post.created_at)}
            {post.is_sample ? " · Sample" : ""}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="More options"
              className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
            >
              <MoreHorizontal className="size-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {post.user_id === me.id ? (
              <DropdownMenuItem className="text-destructive" onSelect={() => setDeleteOpen(true)}>
                <Trash2 /> Delete post
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                <Flag /> Report post
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {post.body ? <RichText text={post.body} className="mt-3 text-[15px] leading-relaxed" /> : null}

      {post.media.length > 0 ? (
        <div className={cn("mt-3 grid gap-1 overflow-hidden rounded-xl", post.media.length > 1 && "grid-cols-2")}>
          {post.media.map((item) => (
            <img
              key={item.id}
              src={item.url}
              alt=""
              loading="lazy"
              className={cn("w-full bg-muted object-cover", post.media.length > 1 ? "aspect-square" : "aspect-[4/5]")}
            />
          ))}
        </div>
      ) : null}

      <footer className="mt-3 -ml-2 flex items-center gap-1">
        <button
          type="button"
          aria-label={engagement.liked ? "Unlike" : "Like"}
          aria-pressed={engagement.liked}
          onClick={engagement.toggleLike}
          className={actionClass}
        >
          <Heart className={cn("size-[18px]", engagement.liked && "fill-like text-like")} />
          {formatCount(engagement.likes)}
        </button>
        <button type="button" aria-label="Comments" onClick={() => setCommentsOpen(true)} className={actionClass}>
          <MessageCircle className="size-[18px]" />
          {formatCount(commentCount)}
        </button>
        <button
          type="button"
          aria-label={engagement.saved ? "Remove from saved" : "Save"}
          onClick={engagement.toggleSave}
          className={actionClass}
        >
          <Bookmark className={cn("size-[18px]", engagement.saved && "fill-current")} />
        </button>
        <button
          type="button"
          aria-label="Share"
          onClick={() => void shareLink("/posts", post.body.slice(0, 80) || "Post")}
          className={actionClass}
        >
          <Share2 className="size-[18px]" />
        </button>
      </footer>

      <CommentsSheet
        target={{ postId: post.id }}
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
        onCountChange={(delta) => setCommentCount((count) => Math.max(0, count + delta))}
      />
      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} targetType="post" targetId={post.id} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this post?"
        description="It will be removed for everyone, along with its likes and comments. This can't be undone."
        confirmLabel="Delete"
        onConfirm={() => remove.mutate()}
      />
    </article>
  );
}
