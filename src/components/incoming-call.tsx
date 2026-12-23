import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Phone, PhoneOff, Video } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { useCallingReady } from "@/hooks/use-calling";
import { useMe } from "@/hooks/use-me";
import { callSettingsQuery, incomingCallsQuery, respondToCall } from "@/lib/calls";
import { formatCoins } from "@/lib/economy-rules";

/** Shows a ringing call to a creator who is available, anywhere in the app. */
export function IncomingCall() {
  const me = useMe();
  const ready = useCallingReady();
  const isCreator = me.profile.is_creator;
  const settings = useQuery({ ...callSettingsQuery(me.id), enabled: ready && isCreator });
  const listening =
    ready && isCreator && settings.data?.availability === "available" && (settings.data.audio_enabled || settings.data.video_enabled);
  const incoming = useQuery({ ...incomingCallsQuery, enabled: listening, refetchInterval: listening ? 4000 : false });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const respond = useMutation({
    mutationFn: (input: { callId: string; accept: boolean }) => respondToCall(input.callId, input.accept),
    onSuccess: (status, input) => {
      void queryClient.invalidateQueries({ queryKey: ["calls"] });
      if (status === "accepted") void navigate({ to: "/call/$callId", params: { callId: input.callId } });
      else if (status === "missed") toast.message("That call was no longer ringing.");
    },
    onError: (error) => toast.error(error.message),
  });

  const call = listening ? incoming.data?.[0] : undefined;
  if (!call) return null;
  const caller = call.caller ?? { display_name: "A member", username: null, avatar_url: null };

  return (
    <div
      role="alertdialog"
      aria-label="Incoming call"
      className="glass fixed inset-x-3 top-3 z-50 mx-auto grid max-w-md grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-3 shadow-glow"
    >
      <UserAvatar person={caller} className="size-11" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{caller.display_name || `@${caller.username ?? "member"}`}</p>
        <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
          {call.kind === "video" ? <Video className="size-3.5" /> : <Phone className="size-3.5" />}
          Incoming {call.kind} call · {formatCoins(call.rate_per_minute)} coins/min
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          size="icon"
          variant="destructive"
          className="rounded-full"
          aria-label="Decline call"
          disabled={respond.isPending}
          onClick={() => respond.mutate({ callId: call.id, accept: false })}
        >
          <PhoneOff />
        </Button>
        <Button
          size="icon"
          className="rounded-full bg-success text-on-media hover:bg-success/90"
          aria-label="Accept call"
          disabled={respond.isPending}
          onClick={() => respond.mutate({ callId: call.id, accept: true })}
        >
          <Phone />
        </Button>
      </div>
    </div>
  );
}
