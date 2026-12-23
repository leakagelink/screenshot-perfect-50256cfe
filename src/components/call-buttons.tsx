import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Phone, Video } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCallingReady } from "@/hooks/use-calling";
import { coinsNeededToStart } from "@/lib/call-rules";
import { callRatesQuery, callSettingsQuery, startCall, type CallKind } from "@/lib/calls";
import { walletQuery } from "@/lib/economy";
import { formatCoins } from "@/lib/economy-rules";

/** Audio and video call buttons on a creator's profile, with the price shown before the call starts. */
export function CallButtons({ creatorId, creatorName }: { creatorId: string; creatorName: string }) {
  const ready = useCallingReady();
  const settings = useQuery({ ...callSettingsQuery(creatorId), enabled: ready });
  const rates = useQuery({ ...callRatesQuery, enabled: ready });
  const [kind, setKind] = useState<CallKind | null>(null);
  const wallet = useQuery({ ...walletQuery, enabled: kind !== null });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const start = useMutation({
    mutationFn: (value: CallKind) => startCall(creatorId, value),
    onSuccess: (callId) => {
      setKind(null);
      void queryClient.invalidateQueries({ queryKey: ["calls"] });
      void navigate({ to: "/call/$callId", params: { callId } });
    },
    onError: (error) => toast.error(error.message),
  });

  if (!ready || !settings.data || !rates.data) return null;
  const { audio_enabled, video_enabled, availability, min_balance_coins } = settings.data;
  if (!audio_enabled && !video_enabled) return null;
  const available = availability === "available";
  const rate = kind === "video" ? rates.data.video : rates.data.audio;
  const needed = coinsNeededToStart(rate, min_balance_coins);
  const balance = wallet.data ? wallet.data.coins + wallet.data.bonus_coins : null;
  const short = balance !== null && balance < needed;

  return (
    <>
      {audio_enabled ? (
        <Button
          variant="secondary"
          size="icon"
          className="size-8 rounded-full"
          aria-label={available ? "Audio call" : `Audio call (creator is ${availability})`}
          disabled={!available}
          onClick={() => setKind("audio")}
        >
          <Phone />
        </Button>
      ) : null}
      {video_enabled ? (
        <Button
          variant="secondary"
          size="icon"
          className="size-8 rounded-full"
          aria-label={available ? "Video call" : `Video call (creator is ${availability})`}
          disabled={!available}
          onClick={() => setKind("video")}
        >
          <Video />
        </Button>
      ) : null}

      <Dialog open={kind !== null} onOpenChange={(open) => (open ? undefined : setKind(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {kind === "video" ? "Video" : "Audio"} call with {creatorName}
            </DialogTitle>
            <DialogDescription>
              {formatCoins(rate)} coins per minute. You pay nothing while it rings; each minute is charged when it starts,
              once you are both connected.
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li>
              Your balance: <span className="font-semibold text-foreground">{balance === null ? "…" : `${formatCoins(balance)} coins`}</span>
              {" · "}needed to start: {formatCoins(needed)} coins
            </li>
            <li>The call ends by itself when your coins run out.</li>
            <li>Calls are not recorded. Be respectful: either of you can end the call and report it.</li>
            <li>You must be {rates.data.minAge} or older to call.</li>
          </ul>
          <DialogFooter>
            {short ? (
              <Button asChild>
                <Link to="/calls">Get more coins</Link>
              </Button>
            ) : (
              <Button
                className="bg-brand-gradient"
                disabled={start.isPending || balance === null || kind === null}
                onClick={() => (kind ? start.mutate(kind) : undefined)}
              >
                {start.isPending ? "Calling…" : "Start call"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
