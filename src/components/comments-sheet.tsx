import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Flag, MessageCircle, Send, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ReportDialog } from "@/components/report-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { useMe } from "@/hooks/use-me";
import { addComment, commentsQuery, deleteComment, type CommentRow, type Target } from "@/lib/api";
import { timeAgo } from "@/lib/rules";

export function CommentsSheet({
  target,
  open,
  onOpenChange,
  onCountChange,
}: {
  target: Target;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCountChange: (delta: number) => void;
}) {
  const me = useMe();
  const queryClient = useQueryClient();
  const options = commentsQuery(target);
  const { data: comments, isPending } = useQuery({ ...options, enabled: open });
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<CommentRow | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: () => addComment(target, text, replyTo?.id ?? null),
    onSuccess: () => {
      setText("");
      setReplyTo(null);
      onCountChange(1);
      return queryClient.invalidateQueries({ queryKey: options.queryKey });
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (comment: CommentRow) => deleteComment(comment.id),
    onSuccess: (_data, comment) => {
      const replies = (comments ?? []).filter((item) => item.parent_id === comment.id).length;
      onCountChange(-(1 + replies));
      return queryClient.invalidateQueries({ queryKey: options.queryKey });
    },
    onError: (error) => toast.error(error.message),
  });

  const roots = (comments ?? []).filter((comment) => !comment.parent_id);
  const repliesOf = (id: string) => (comments ?? []).filter((comment) => comment.parent_id === id);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim() && !add.isPending) add.mutate();
  }

  const renderComment = (comment: CommentRow, isReply: boolean) => (
    <li key={comment.id} className={isReply ? "ml-12" : undefined}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        <UserAvatar person={comment.author} className={isReply ? "size-7" : "size-9"} />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm">
            {comment.author.username ? (
              <Link
                to="/u/$username"
                params={{ username: comment.author.username }}
                className="truncate font-semibold hover:underline"
              >
                {comment.author.username}
              </Link>
            ) : (
              <span className="truncate font-semibold">Member</span>
            )}
            {comment.author.is_verified ? <VerifiedBadge className="size-3.5" /> : null}
            <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(comment.created_at)}</span>
          </div>
          <p className="mt-0.5 text-sm break-words whitespace-pre-wrap">{comment.body}</p>
          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
            {!isReply ? (
              <button type="button" className="font-medium hover:text-foreground" onClick={() => setReplyTo(comment)}>
                Reply
              </button>
            ) : null}
            {comment.user_id === me.id ? (
              <button
                type="button"
                className="inline-flex items-center gap-1 hover:text-destructive"
                onClick={() => remove.mutate(comment)}
              >
                <Trash2 className="size-3" /> Delete
              </button>
            ) : (
              <button
                type="button"
                className="inline-flex items-center gap-1 hover:text-foreground"
                onClick={() => setReportId(comment.id)}
              >
                <Flag className="size-3" /> Report
              </button>
            )}
          </div>
        </div>
      </div>
    </li>
  );

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="mx-auto flex h-[72dvh] max-w-xl flex-col gap-0 rounded-t-3xl border-border p-0"
        >
          <SheetHeader className="border-b border-border px-5 py-4 text-left">
            <SheetTitle>Comments</SheetTitle>
            <SheetDescription className="sr-only">Read and write comments</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {isPending ? (
              <div className="space-y-4">
                {[0, 1, 2].map((item) => (
                  <Skeleton key={item} className="h-12 w-full rounded-xl" />
                ))}
              </div>
            ) : roots.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground">
                <MessageCircle className="size-8" />
                <p className="text-sm">No comments yet. Start the conversation.</p>
              </div>
            ) : (
              <ul className="space-y-4">
                {roots.map((comment) => (
                  <li key={comment.id}>
                    <ul className="space-y-3">
                      {renderComment(comment, false)}
                      {repliesOf(comment.id).map((reply) => renderComment(reply, true))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <form onSubmit={submit} className="border-t border-border px-4 pt-3 pb-4">
            {replyTo ? (
              <p className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>Replying to @{replyTo.author.username}</span>
                <button type="button" className="font-medium hover:text-foreground" onClick={() => setReplyTo(null)}>
                  Cancel
                </button>
              </p>
            ) : null}
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Input
                value={text}
                maxLength={1000}
                placeholder="Add a comment"
                aria-label="Add a comment"
                onChange={(event) => setText(event.target.value)}
                className="h-11 rounded-full px-4"
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Send comment"
                disabled={!text.trim() || add.isPending}
                className="size-11 rounded-full bg-brand-gradient"
              >
                <Send />
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
      {reportId ? (
        <ReportDialog
          open
          onOpenChange={(next) => {
            if (!next) setReportId(null);
          }}
          targetType="comment"
          targetId={reportId}
        />
      ) : null}
    </>
  );
}
