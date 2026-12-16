import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button, type ButtonProps } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { followingQuery, setFollow } from "@/lib/api";
import { cn } from "@/lib/utils";

export function useFollow(profileId: string) {
  const me = useMe();
  const queryClient = useQueryClient();
  const { data: following } = useQuery(followingQuery);
  const isFollowing = following?.includes(profileId) ?? false;
  const mutation = useMutation({
    mutationFn: (follow: boolean) => setFollow(profileId, follow),
    onMutate: async (follow) => {
      await queryClient.cancelQueries({ queryKey: followingQuery.queryKey });
      const previous = queryClient.getQueryData(followingQuery.queryKey);
      queryClient.setQueryData(followingQuery.queryKey, (list = []) =>
        follow ? [...list, profileId] : list.filter((id) => id !== profileId),
      );
      return { previous };
    },
    onError: (error, _follow, context) => {
      queryClient.setQueryData(followingQuery.queryKey, context?.previous);
      toast.error(error.message);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: followingQuery.queryKey });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["creators"] });
    },
  });
  return {
    isSelf: me.id === profileId,
    isFollowing,
    pending: mutation.isPending,
    toggle: () => mutation.mutate(!isFollowing),
  };
}

export function FollowButton({
  profileId,
  className,
  size = "sm",
}: {
  profileId: string;
  className?: string;
  size?: ButtonProps["size"];
}) {
  const { isSelf, isFollowing, pending, toggle } = useFollow(profileId);
  if (isSelf) return null;
  return (
    <Button
      size={size}
      variant={isFollowing ? "secondary" : "default"}
      disabled={pending}
      onClick={toggle}
      className={cn("rounded-full", !isFollowing && "bg-brand-gradient", className)}
    >
      {isFollowing ? "Following" : "Follow"}
    </Button>
  );
}
