import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { RouteError, RouteNotFound } from "@/components/page-parts";
import { VideoFeed } from "@/components/video-feed";
import { videoQuery } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/_app/v/$videoId")({
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.videoId)) throw notFound();
    const video = await context.queryClient.ensureQueryData(videoQuery(params.videoId));
    if (!video || video.status !== "published") throw notFound();
    return { caption: video.caption, author: video.author.username };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `@${loaderData.author} on ${DEFAULT_BRAND}` },
          { name: "description", content: loaderData.caption || `A video by @${loaderData.author}.` },
          { property: "og:title", content: `@${loaderData.author} on ${DEFAULT_BRAND}` },
          { property: "og:description", content: loaderData.caption || `A video by @${loaderData.author}.` },
          { property: "og:type", content: "video.other" },
          { name: "twitter:card", content: "summary" },
        ]
      : [{ title: `Video — ${DEFAULT_BRAND}` }, { name: "robots", content: "noindex" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound what="video" />,
  component: VideoPage,
});

function VideoPage() {
  const { videoId } = Route.useParams();
  const router = useRouter();
  const { data: video } = useSuspenseQuery(videoQuery(videoId));
  if (!video) return <RouteNotFound what="video" />;

  return (
    <div className="relative h-[calc(100dvh-4rem)] bg-stage md:h-dvh">
      <button
        type="button"
        aria-label="Go back"
        onClick={() => router.history.back()}
        className="absolute top-3 left-3 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full bg-scrim text-on-media backdrop-blur-md"
      >
        <ArrowLeft className="size-5" />
      </button>
      <VideoFeed videos={[video]} />
    </div>
  );
}
