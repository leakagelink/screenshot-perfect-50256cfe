import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Ban, Flag, Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/page-parts";
import { ReportDialog } from "@/components/report-dialog";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { useMe } from "@/hooks/use-me";
import { DEFAULT_BRAND } from "@/lib/brand";
import { callEndText, callStatusLabel, formatDuration, remainingCallSeconds } from "@/lib/call-rules";
import { callQuery, respondToCall, setCallerBlocked } from "@/lib/calls";
import { getCallToken, hangUpCall, syncCall } from "@/lib/calls.functions";
import { formatCoins } from "@/lib/economy-rules";

export const Route = createFileRoute("/_authenticated/_app/call/$callId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(callQuery(params.callId)),
  head: () => ({
    meta: [
      { title: `Call — ${DEFAULT_BRAND}` },
      { name: "description", content: "Your audio or video call with a creator." },
      { property: "og:title", content: `Call — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Your audio or video call with a creator." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound what="call" />,
  component: CallScreen,
});

const LIVE = ["ringing", "accepted", "active"];

function CallScreen() {
  const { callId } = Route.useParams();
  const me = useMe();
  const queryClient = useQueryClient();
  const sync = useServerFn(syncCall);
  const hangUp = useServerFn(hangUpCall);
  const fetchToken = useServerFn(getCallToken);
  const { data: base } = useSuspenseQuery(callQuery(callId));
  const isCaller = base.caller_id === me.id;
  const other = (isCaller ? base.creator : base.caller) ?? { id: "", display_name: "Member", username: null, avatar_url: null };

  // The heartbeat: the server checks who is in the room and bills on its own clock.
  const live = useQuery({
    queryKey: ["calls", "state", callId],
    queryFn: async () => {
      const result = await sync({ data: { callId } });
      if (!result.ok) throw new Error(result.error);
      return { ...result.call, clockOffset: Date.parse(result.call.server_now) - Date.now() };
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (!status) return 5000;
      if (status === "active") return 10_000;
      return LIVE.includes(status) ? 2500 : false;
    },
    retry: 1,
  });
  const state = live.data;
  const status = state?.status ?? base.status;
  const inRoom = status === "accepted" || status === "active";
  const over = !LIVE.includes(status);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (status !== "active") return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [status]);

  // ---------- media ----------
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const remoteAudio = useRef<HTMLAudioElement>(null);
  const localVideo = useRef<HTMLVideoElement>(null);
  const roomRef = useRef<import("livekit-client").Room | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [remoteVideoOn, setRemoteVideoOn] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const kind = base.kind;
  const refetchState = live.refetch;
  // Kept in a ref so the room is not rebuilt when the helper's identity changes between renders.
  const fetchTokenRef = useRef(fetchToken);
  fetchTokenRef.current = fetchToken;

  useEffect(() => {
    if (!inRoom) return;
    let cancelled = false;
    let room: import("livekit-client").Room | undefined;
    void (async () => {
      const pass = await fetchTokenRef.current({ data: { callId } });
      if (!pass.ok) throw new Error(pass.error);
      const { Room, RoomEvent, Track } = await import("livekit-client");
      if (cancelled) return;
      room = new Room({ adaptiveStream: true, dynacast: true });
      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === Track.Kind.Video) {
          if (remoteVideo.current) track.attach(remoteVideo.current);
          setRemoteVideoOn(true);
        } else if (remoteAudio.current) {
          track.attach(remoteAudio.current);
        }
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        track.detach();
        if (track.kind === Track.Kind.Video) setRemoteVideoOn(false);
      });
      room.on(RoomEvent.LocalTrackPublished, (publication) => {
        if (publication.source === Track.Source.Camera && localVideo.current) publication.track?.attach(localVideo.current);
      });
      room.on(RoomEvent.ParticipantDisconnected, () => void refetchState());
      await room.connect(pass.url, pass.token);
      if (cancelled) {
        await room.disconnect();
        return;
      }
      roomRef.current = room;
      await room.localParticipant.setMicrophoneEnabled(true);
      if (kind === "video") await room.localParticipant.setCameraEnabled(true);
      void refetchState();
    })().catch((error: unknown) => {
      if (cancelled) return;
      const name = error instanceof Error ? error.name : "";
      setMediaError(
        name === "NotAllowedError" || name === "NotFoundError"
          ? `Allow ${kind === "video" ? "camera and microphone" : "microphone"} access in your browser to join this call.`
          : error instanceof Error
            ? error.message
            : "We couldn't connect this call.",
      );
    });
    return () => {
      cancelled = true;
      roomRef.current = null;
      void room?.disconnect();
    };
  }, [inRoom, callId, kind, refetchState]);

  useEffect(() => {
    if (!over) return;
    void queryClient.invalidateQueries({ queryKey: ["calls", "one", callId] });
    void queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
    void queryClient.invalidateQueries({ queryKey: ["wallet"] });
  }, [over, callId, queryClient]);

  const end = useMutation({
    mutationFn: async () => {
      const result = await hangUp({ data: { callId } });
      if (!result.ok) throw new Error(result.error);
    },
    onSettled: () => void live.refetch(),
    onError: (error) => toast.error(error.message),
  });
  const answer = useMutation({
    mutationFn: (accept: boolean) => respondToCall(callId, accept),
    onSettled: () => void live.refetch(),
    onError: (error) => toast.error(error.message),
  });

  // ---------- clock and balance ----------
  const connectedSeconds =
    state?.connected_at && status === "active" ? Math.max((now + state.clockOffset - Date.parse(state.connected_at)) / 1000, 0) : 0;
  const remaining =
    state && status === "active" && state.caller_balance !== null
      ? remainingCallSeconds({
          connectedSeconds,
          billedMinutes: state.billed_minutes,
          balance: state.caller_balance,
          ratePerMinute: state.rate_per_minute,
        })
      : null;
  const outOfTime = remaining !== null && remaining <= 0;
  useEffect(() => {
    if (outOfTime) void refetchState();
  }, [outOfTime, refetchState]);

  const name = other.display_name || `@${other.username ?? "member"}`;

  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-between overflow-hidden bg-stage px-4 py-8 text-on-media md:min-h-dvh">
      {kind === "video" ? (
        <video
          ref={remoteVideo}
          autoPlay
          playsInline
          className={remoteVideoOn && !over ? "absolute inset-0 size-full object-cover" : "hidden"}
        />
      ) : null}
      <audio ref={remoteAudio} autoPlay />
      {remoteVideoOn && !over ? <div className="absolute inset-0 bg-scrim/40" aria-hidden /> : null}

      <header className="relative z-10 flex flex-col items-center gap-2 text-center">
        {!remoteVideoOn || over ? <UserAvatar person={other} className="size-28 border-2 border-on-media/30 text-3xl" /> : null}
        <h1 className="text-2xl font-bold">{name}</h1>
        <p className="text-sm text-on-media/80" role="status">
          {status === "ringing"
            ? isCaller
              ? "Ringing… you are not charged until you are both connected."
              : `Incoming ${kind} call`
            : status === "accepted"
              ? "Connecting…"
              : status === "active"
                ? `${kind === "video" ? "Video" : "Audio"} call · ${formatDuration(connectedSeconds)}`
                : callStatusLabel(status)}
        </p>
        {status === "active" && state ? (
          <p className="rounded-full bg-scrim px-3 py-1 text-xs">
            {formatCoins(state.rate_per_minute)} coins/min · {formatCoins(state.coins_charged)} charged
            {remaining !== null ? ` · about ${formatDuration(remaining)} left (${formatCoins(state.caller_balance ?? 0)} coins)` : ""}
          </p>
        ) : null}
        {mediaError && !over ? <p className="max-w-sm rounded-xl bg-destructive px-3 py-2 text-sm text-destructive-foreground">{mediaError}</p> : null}
        {live.error && !over ? <p className="max-w-sm text-xs text-on-media/70">{live.error.message} Retrying…</p> : null}
      </header>

      {kind === "video" && !over ? (
        <video
          ref={localVideo}
          autoPlay
          playsInline
          muted
          className={inRoom && !cameraOff ? "absolute right-4 bottom-32 z-10 h-40 w-28 rounded-2xl border border-on-media/30 object-cover" : "hidden"}
        />
      ) : null}

      {over ? (
        <Receipt call={base} isCaller={isCaller} otherId={other.id} name={name} reason={state?.end_reason ?? base.end_reason} />
      ) : (
        <div className="relative z-10 flex items-center gap-4">
          {status === "ringing" && !isCaller ? (
            <>
              <Button
                size="icon"
                variant="destructive"
                className="size-14 rounded-full"
                aria-label="Decline call"
                disabled={answer.isPending}
                onClick={() => answer.mutate(false)}
              >
                <PhoneOff />
              </Button>
              <Button
                size="icon"
                className="size-14 rounded-full bg-success text-on-media hover:bg-success/90"
                aria-label="Accept call"
                disabled={answer.isPending}
                onClick={() => answer.mutate(true)}
              >
                <Phone />
              </Button>
            </>
          ) : (
            <>
              {inRoom ? (
                <Button
                  size="icon"
                  variant="secondary"
                  className="size-12 rounded-full"
                  aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                  aria-pressed={muted}
                  onClick={() => {
                    void roomRef.current?.localParticipant.setMicrophoneEnabled(muted);
                    setMuted(!muted);
                  }}
                >
                  {muted ? <MicOff /> : <Mic />}
                </Button>
              ) : null}
              <Button
                size="icon"
                variant="destructive"
                className="size-14 rounded-full"
                aria-label={status === "ringing" ? "Cancel call" : "End call"}
                disabled={end.isPending}
                onClick={() => end.mutate()}
              >
                <PhoneOff />
              </Button>
              {inRoom && kind === "video" ? (
                <Button
                  size="icon"
                  variant="secondary"
                  className="size-12 rounded-full"
                  aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
                  aria-pressed={cameraOff}
                  onClick={() => {
                    void roomRef.current?.localParticipant.setCameraEnabled(cameraOff);
                    setCameraOff(!cameraOff);
                  }}
                >
                  {cameraOff ? <VideoOff /> : <Video />}
                </Button>
              ) : null}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Receipt({
  call,
  isCaller,
  otherId,
  name,
  reason,
}: {
  call: { id: string; kind: string; connected_at: string | null; ended_at: string | null; billed_minutes: number; coins_charged: number; creator_earned: number; refunded: boolean; rate_per_minute: number };
  isCaller: boolean;
  otherId: string;
  name: string;
  reason: string | null;
}) {
  const [reportOpen, setReportOpen] = useState(false);
  const queryClient = useQueryClient();
  const block = useMutation({
    mutationFn: () => setCallerBlocked(otherId, true),
    onSuccess: () => {
      toast.success(`${name} can no longer call you`);
      void queryClient.invalidateQueries({ queryKey: ["calls", "blocked"] });
    },
    onError: (error) => toast.error(error.message),
  });
  const seconds = call.connected_at && call.ended_at ? (Date.parse(call.ended_at) - Date.parse(call.connected_at)) / 1000 : 0;
  const rows = call.connected_at
    ? [
        { label: "Time connected", value: formatDuration(seconds) },
        { label: "Rate", value: `${formatCoins(call.rate_per_minute)} coins/min` },
        { label: "Minutes billed", value: call.refunded ? "0 (refunded)" : String(call.billed_minutes) },
        isCaller
          ? { label: "Coins charged", value: call.refunded ? "0 (refunded in full)" : formatCoins(call.coins_charged) }
          : { label: "You earned (pending approval)", value: `${formatCoins(call.creator_earned)} coins` },
      ]
    : [];
  return (
    <section className="relative z-10 w-full max-w-sm rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="text-lg font-bold">Call summary</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {call.refunded ? "The call ended right away, so it was refunded in full." : callEndText(reason)}
      </p>
      {rows.length > 0 ? (
        <dl className="mt-4 divide-y divide-border text-sm">
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="font-semibold">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild className="bg-brand-gradient">
          <Link to="/calls">Call history</Link>
        </Button>
        <Button variant="secondary" onClick={() => setReportOpen(true)}>
          <Flag /> Report
        </Button>
        {!isCaller && otherId ? (
          <Button variant="secondary" disabled={block.isPending || block.isSuccess} onClick={() => block.mutate()}>
            <Ban /> {block.isSuccess ? "Blocked" : "Block caller"}
          </Button>
        ) : null}
      </div>
      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} targetType="call" targetId={call.id} />
    </section>
  );
}
