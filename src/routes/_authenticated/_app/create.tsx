import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { HelpCircle, ImagePlus, ListChecks, Type, Upload, Users, Video, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Page, PageTitle } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMe } from "@/hooks/use-me";
import { createPost, createVideo } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";
import { fileExtension, uploadMedia } from "@/lib/media";
import { extractHashtags, MAX_IMAGE_BYTES, MAX_POST_IMAGES, MAX_VIDEO_BYTES } from "@/lib/rules";
import { cn } from "@/lib/utils";

type Kind = "video" | "photo" | "text";

export const Route = createFileRoute("/_authenticated/_app/create")({
  validateSearch: (search: Record<string, unknown>): { type?: "photo" | "text" } => {
    const type = search["type"];
    return type === "photo" || type === "text" ? { type } : {};
  },
  head: () => ({
    meta: [
      { title: `Create — ${DEFAULT_BRAND}` },
      { name: "description", content: "Upload a short video, share photos or write a post." },
      { property: "og:title", content: `Create — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Upload a short video, share photos or write a post." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Create,
});

const KINDS: { id: Kind; label: string; icon: typeof Video }[] = [
  { id: "video", label: "Video", icon: Video },
  { id: "photo", label: "Photos", icon: ImagePlus },
  { id: "text", label: "Text", icon: Type },
];

const LATER = [
  { label: "Poll", icon: ListChecks },
  { label: "Q&A", icon: HelpCircle },
  { label: "Collaboration video", icon: Users },
];

function Create() {
  const me = useMe();
  const { type } = Route.useSearch();
  const kind: Kind = type ?? "video";
  const blocked = me.profile.status !== "active";

  return (
    <Page>
      <PageTitle title="Create" />
      <nav aria-label="What to create" className="grid grid-cols-3 gap-2">
        {KINDS.map((item) => (
          <Link
            key={item.id}
            to="/create"
            search={item.id === "video" ? {} : { type: item.id }}
            aria-current={item.id === kind ? "page" : undefined}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-2 py-4 text-sm font-medium text-muted-foreground transition-colors",
              item.id === kind && "border-transparent bg-brand-gradient text-primary-foreground shadow-glow",
            )}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {blocked ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            Posting is paused while your account is suspended.
          </p>
        ) : kind === "video" ? (
          <VideoForm userId={me.id} />
        ) : (
          <PostForm key={kind} userId={me.id} kind={kind} />
        )}
      </div>

      <section className="mt-10">
        <h2 className="text-sm font-semibold text-muted-foreground">Coming in a later phase</h2>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {LATER.map((item) => (
            <li
              key={item.label}
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-border px-2 py-4 text-center text-xs text-muted-foreground"
            >
              <item.icon className="size-5" />
              {item.label}
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase">Not yet</span>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}

function HashtagHint({ text }: { text: string }) {
  const tags = extractHashtags(text);
  return (
    <p className="text-xs text-muted-foreground">
      {tags.length > 0 ? `Hashtags: ${tags.map((tag) => `#${tag}`).join(" ")}` : "Add #hashtags so people can find this."}
    </p>
  );
}

function VideoForm({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const previewRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnail, setThumbnail] = useState<Blob | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [caption, setCaption] = useState("");
  const [music, setMusic] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function pick(next: File | undefined) {
    if (!next) return;
    if (!["video/mp4", "video/webm", "video/quicktime"].includes(next.type)) {
      toast.error("Please choose an MP4, MOV or WebM video.");
      return;
    }
    if (next.size > MAX_VIDEO_BYTES) {
      toast.error("That video is over 50 MB. Please choose a shorter or smaller one.");
      return;
    }
    setFile(next);
    setThumbnail(null);
    setDuration(null);
    setPreviewUrl(URL.createObjectURL(next));
  }

  // Grab a cover image from the video itself, about a second in.
  function captureThumbnail() {
    const element = previewRef.current;
    if (!element || thumbnail || element.videoWidth === 0) return;
    const scale = Math.min(1, 720 / element.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(element.videoWidth * scale);
    canvas.height = Math.round(element.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(element, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (blob) setThumbnail(blob);
    }, "image/jpeg", 0.82);
  }

  const publish = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Choose a video first.");
      const videoUrl = await uploadMedia(file, userId, "videos", fileExtension(file));
      const thumbnailUrl = thumbnail ? await uploadMedia(thumbnail, userId, "thumbnails", "jpg") : null;
      return createVideo({ videoUrl, thumbnailUrl, caption, musicTitle: music, duration });
    },
    onSuccess: async (videoId) => {
      toast.success("Your video is live");
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      void queryClient.invalidateQueries({ queryKey: ["videos"] });
      void queryClient.invalidateQueries({ queryKey: ["hashtags"] });
      await navigate({ to: "/v/$videoId", params: { videoId } });
    },
    onError: (error) => toast.error(error.message),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    publish.mutate();
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {previewUrl ? (
        <div className="relative mx-auto w-48 overflow-hidden rounded-2xl border border-border bg-stage">
          <video
            ref={previewRef}
            src={previewUrl}
            muted
            playsInline
            controls
            className="aspect-[9/16] w-full object-cover"
            onLoadedMetadata={(event) => {
              const total = event.currentTarget.duration;
              setDuration(Number.isFinite(total) ? Math.round(total * 10) / 10 : null);
              event.currentTarget.currentTime = Number.isFinite(total) ? Math.min(1, total / 2) : 0;
            }}
            onSeeked={captureThumbnail}
          />
          <button
            type="button"
            aria-label="Remove video"
            onClick={() => {
              setFile(null);
              setPreviewUrl(null);
              setThumbnail(null);
            }}
            className="absolute top-2 right-2 flex size-8 cursor-pointer items-center justify-center rounded-full bg-scrim text-on-media"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor="video-file"
          className="flex cursor-pointer flex-col items-center gap-3 rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center transition-colors hover:bg-accent"
        >
          <span className="flex size-14 items-center justify-center rounded-full bg-brand-gradient text-primary-foreground">
            <Upload className="size-6" />
          </span>
          <span className="font-semibold">Choose a video</span>
          <span className="text-sm text-muted-foreground">Vertical works best. MP4, MOV or WebM, up to 50 MB.</span>
        </label>
      )}
      <input
        id="video-file"
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        className="sr-only"
        onChange={(event) => {
          pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <div className="space-y-2">
        <Label htmlFor="caption">Caption</Label>
        <Textarea
          id="caption"
          value={caption}
          maxLength={2200}
          rows={3}
          placeholder="Say something about it… #hashtags"
          onChange={(event) => setCaption(event.target.value)}
        />
        <HashtagHint text={caption} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="music">Sound or music credit (optional)</Label>
        <Input
          id="music"
          value={music}
          maxLength={120}
          placeholder="Song title – artist"
          onChange={(event) => setMusic(event.target.value)}
        />
      </div>

      <Button
        type="submit"
        disabled={!file || publish.isPending}
        className="h-12 w-full rounded-full bg-brand-gradient text-base"
      >
        {publish.isPending ? "Uploading… keep this page open" : "Post video"}
      </Button>
    </form>
  );
}

function PostForm({ userId, kind }: { userId: string; kind: "photo" | "text" }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [images, setImages] = useState<{ file: File; url: string }[]>([]);

  useEffect(() => {
    return () => images.forEach((image) => URL.revokeObjectURL(image.url));
    // Only on unmount: previews stay valid while the list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addImages(list: FileList | null) {
    const picked = Array.from(list ?? []).filter((file) => file.type.startsWith("image/"));
    if (picked.some((file) => file.size > MAX_IMAGE_BYTES)) {
      toast.error("Each photo must be under 10 MB.");
      return;
    }
    const room = MAX_POST_IMAGES - images.length;
    if (picked.length > room) toast.error(`You can add up to ${MAX_POST_IMAGES} photos.`);
    setImages((current) => [
      ...current,
      ...picked.slice(0, room).map((file) => ({ file, url: URL.createObjectURL(file) })),
    ]);
  }

  const publish = useMutation({
    mutationFn: async () => {
      const urls: string[] = [];
      for (const image of images) {
        urls.push(await uploadMedia(image.file, userId, "images", fileExtension(image.file)));
      }
      await createPost(kind, body, urls);
    },
    onSuccess: async () => {
      toast.success("Posted");
      void queryClient.invalidateQueries({ queryKey: ["posts"] });
      void queryClient.invalidateQueries({ queryKey: ["hashtags"] });
      await navigate({ to: "/posts" });
    },
    onError: (error) => toast.error(error.message),
  });

  const ready = kind === "photo" ? images.length > 0 : body.trim().length > 0;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        publish.mutate();
      }}
      className="space-y-5"
    >
      {kind === "photo" ? (
        <div>
          <ul className="grid grid-cols-3 gap-2">
            {images.map((image, index) => (
              <li key={image.url} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                <img src={image.url} alt={`Photo ${index + 1}`} className="size-full object-cover" />
                <button
                  type="button"
                  aria-label={`Remove photo ${index + 1}`}
                  onClick={() => setImages((current) => current.filter((item) => item.url !== image.url))}
                  className="absolute top-1.5 right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full bg-scrim text-on-media"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
            {images.length < MAX_POST_IMAGES ? (
              <li>
                <label
                  htmlFor="post-images"
                  className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-card text-xs text-muted-foreground hover:bg-accent"
                >
                  <ImagePlus className="size-5" />
                  Add photos
                </label>
              </li>
            ) : null}
          </ul>
          <input
            id="post-images"
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(event) => {
              addImages(event.target.files);
              event.target.value = "";
            }}
          />
          <p className="mt-2 text-xs text-muted-foreground">Up to {MAX_POST_IMAGES} photos, 10 MB each.</p>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="post-body">{kind === "photo" ? "Caption" : "What's on your mind?"}</Label>
        <Textarea
          id="post-body"
          value={body}
          maxLength={5000}
          rows={kind === "photo" ? 3 : 7}
          onChange={(event) => setBody(event.target.value)}
        />
        <HashtagHint text={body} />
      </div>

      <Button
        type="submit"
        disabled={!ready || publish.isPending}
        className="h-12 w-full rounded-full bg-brand-gradient text-base"
      >
        {publish.isPending ? "Posting…" : "Post"}
      </Button>
    </form>
  );
}
