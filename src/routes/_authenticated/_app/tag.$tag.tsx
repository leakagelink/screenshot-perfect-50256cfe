import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Hash } from "lucide-react";

import { EmptyState, Page, RouteError, RouteNotFound } from "@/components/page-parts";
import { PostCard } from "@/components/post-card";
import { VideoGrid } from "@/components/video-grid";
import { hashtagQuery } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/_app/tag/$tag")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(hashtagQuery(params.tag)),
  head: ({ params }) => ({
    meta: [
      { title: `#${params.tag} — ${DEFAULT_BRAND}` },
      { name: "description", content: `Videos and posts tagged #${params.tag}.` },
      { property: "og:title", content: `#${params.tag} — ${DEFAULT_BRAND}` },
      { property: "og:description", content: `Videos and posts tagged #${params.tag}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound what="hashtag" />,
  component: TagPage,
});

function TagPage() {
  const { tag } = Route.useParams();
  const { data } = useSuspenseQuery(hashtagQuery(tag));
  const total = data.videos.length + data.posts.length;

  return (
    <Page>
      <div className="mb-6 flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-primary-foreground">
          <Hash className="size-7" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">#{tag}</h1>
          <p className="text-sm text-muted-foreground">
            {total} {total === 1 ? "video or post" : "videos and posts"}
          </p>
        </div>
      </div>
      {total === 0 ? (
        <EmptyState icon={Hash} title="Nothing tagged yet" text={`Be the first to use #${tag} in a caption.`} />
      ) : (
        <div className="space-y-5">
          {data.videos.length > 0 ? <VideoGrid videos={data.videos} /> : null}
          {data.posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </Page>
  );
}
