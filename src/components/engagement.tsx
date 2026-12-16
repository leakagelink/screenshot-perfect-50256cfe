import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { setLike, setSaved, type Target } from "@/lib/api";

/** Like and save state for one video or post. The screen updates at once and rolls back if saving fails. */
export function useEngagement(target: Target, initial: { liked: boolean; saved: boolean; likes: number }) {
  const [liked, setLikedState] = useState(initial.liked);
  const [likes, setLikes] = useState(initial.likes);
  const [saved, setSavedState] = useState(initial.saved);

  const like = useMutation({
    mutationFn: (on: boolean) => setLike(target, on),
    onMutate: (on) => {
      setLikedState(on);
      setLikes((count) => Math.max(0, count + (on ? 1 : -1)));
    },
    onError: (error, on) => {
      setLikedState(!on);
      setLikes((count) => Math.max(0, count + (on ? -1 : 1)));
      toast.error(error.message);
    },
  });

  const save = useMutation({
    mutationFn: (on: boolean) => setSaved(target, on),
    onMutate: (on) => setSavedState(on),
    onSuccess: (_data, on) => toast.success(on ? "Saved" : "Removed from saved"),
    onError: (error, on) => {
      setSavedState(!on);
      toast.error(error.message);
    },
  });

  return {
    liked,
    likes,
    saved,
    toggleLike: () => {
      if (!like.isPending) like.mutate(!liked);
    },
    toggleSave: () => {
      if (!save.isPending) save.mutate(!saved);
    },
  };
}

export async function shareLink(path: string, title: string): Promise<void> {
  const url = `${window.location.origin}${path}`;
  try {
    if (typeof navigator.share === "function") {
      await navigator.share({ title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    toast.error("Couldn't share this link");
  }
}
