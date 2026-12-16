import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { StickyNote, Users, Video } from "lucide-react";
import { useCallback, useMemo } from "react";

import { EmptyState } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoFeed } from "@/components/video-feed";
import { FEED_PAGE, fetchFeed, type FeedTab } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/home")({
  validateSearch: (search: Record<string, unknown>): { tab?: "following" | "trending" } => {
    const tab = search["tab"];
    return tab === "following" || tab === "trending" ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: `Home — ${DEFAULT_BRAND}` },
      { name: "description", content: "Your video feed: For You, Following and Trending." },
      { property: "og:title", content: `Home — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Your video feed: For You, Following and Trending." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomeFeed,
});

const TABS: { id: FeedTab; label: string }[] = [
  { id: "foryou", label: "For You" },
  { id: "following", label: "Following" },
  { id: "trending", label: "Trending" },
];

function HomeFeed() {
  const search = Route.useSearch();
  const tab: FeedTab = search.tab ?? "foryou";
  const feed = useInfiniteQuery({
    queryKey: ["feed", tab],
    queryFn: ({ pageParam }) => fetchFeed(tab, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => (lastPage.length < FEED_PAGE ? undefined : pages.length),
  });

  const videos = useMemo(() => {
    const seen = new Set<string>();
    return (feed.data?.pages ?? []).flat().filter((video) => !seen.has(video.id) && seen.add(video.id));
  }, [feed.data]);

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = feed;
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="relative h-[calc(100dvh-4rem)] bg-stage md:h-dvh">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center bg-linear-to-b from-scrim to-transparent px-3 pt-3 pb-8">
        <div className="pointer-events-auto flex w-full max-w-[460px] items-center justify-between gap-2">
          <nav aria-label="Feeds" className="flex items-center gap-1">
            {TABS.map((item) => (
              <Link
                key={item.id}
                to="/home"
                search={item.id === "foryou" ? {} : { tab: item.id }}
                aria-current={item.id === tab ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-semibold text-on-media/70 transition-colors",
                  item.id === tab && "bg-scrim text-on-media backdrop-blur-md",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            to="/posts"
            className="flex items-center gap-1.5 rounded-full bg-scrim px-3 py-1.5 text-sm font-semibold text-on-media backdrop-blur-md"
          >
            <StickyNote className="size-4" /> Posts
          </Link>
        </div>
      </div>

      {feed.isPending ? (
        <div className="flex h-full justify-center md:py-3" aria-busy="true" aria-label="Loading videos">
          <Skeleton className="h-full w-full max-w-[460px] md:rounded-3xl" />
        </div>
      ) : feed.isError ? (
        <div className="flex h-full items-center justify-center px-6">
          <div className="w-full max-w-sm rounded-2xl bg-background p-6 text-center">
            <h1 className="text-lg font-semibold">The feed didn't load</h1>
            <p className="mt-2 text-sm text-muted-foreground">{feed.error.message}</p>
            <Button className="mt-4" onClick={() => void feed.refetch()}>
              Try again
            </Button>
          </div>
        </div>
      ) : videos.length === 0 ? (
        <div className="flex h-full items-center justify-center px-6">
          <div className="w-full max-w-sm rounded-3xl bg-background p-2">
            {tab === "following" ? (
              <EmptyState
                icon={Users}
                title="Nothing here yet"
                text="Follow a few creators and their newest videos will show up in this feed."
                action={
                  <Button asChild className="bg-brand-gradient">
                    <Link to="/explore">Find creators</Link>
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Video}
                title="No videos yet"
                text="Be the first to share one."
                action={
                  <Button asChild className="bg-brand-gradient">
                    <Link to="/create">Upload a video</Link>
                  </Button>
                }
              />
            )}
          </div>
        </div>
      ) : (
        <VideoFeed key={tab} videos={videos} onNearEnd={loadMore} />
      )}
    </div>
  );
}
