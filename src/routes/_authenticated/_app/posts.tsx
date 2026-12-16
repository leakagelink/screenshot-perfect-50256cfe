import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PenLine, StickyNote } from "lucide-react";

import { EmptyState, ListSkeleton, Page, PageTitle } from "@/components/page-parts";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { fetchPosts, LIST_PAGE } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/posts")({
  validateSearch: (search: Record<string, unknown>): { sort?: "popular" } =>
    search["sort"] === "popular" ? { sort: "popular" } : {},
  head: () => ({
    meta: [
      { title: `Posts — ${DEFAULT_BRAND}` },
      { name: "description", content: "Photos and thoughts from the community." },
      { property: "og:title", content: `Posts — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Photos and thoughts from the community." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Posts,
});

function Posts() {
  const { sort } = Route.useSearch();
  const order = sort ?? "new";
  const posts = useInfiniteQuery({
    queryKey: ["posts", "feed", order],
    queryFn: ({ pageParam }) => fetchPosts(pageParam, order),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => (lastPage.length < LIST_PAGE ? undefined : pages.length),
  });
  const items = (posts.data?.pages ?? []).flat();
  const chip = "rounded-full px-4 py-1.5 text-sm font-medium transition-colors";

  return (
    <Page>
      <PageTitle
        title="Posts"
        action={
          <Button asChild size="sm" className="rounded-full bg-brand-gradient">
            <Link to="/create" search={{ type: "text" }}>
              <PenLine /> New post
            </Link>
          </Button>
        }
      />
      <nav aria-label="Sort posts" className="mb-4 flex gap-2">
        <Link
          to="/posts"
          search={{}}
          className={cn(chip, order === "new" ? "bg-accent text-foreground" : "text-muted-foreground")}
        >
          Latest
        </Link>
        <Link
          to="/posts"
          search={{ sort: "popular" }}
          className={cn(chip, order === "popular" ? "bg-accent text-foreground" : "text-muted-foreground")}
        >
          Popular
        </Link>
      </nav>
      {posts.isPending ? (
        <ListSkeleton />
      ) : posts.isError ? (
        <p className="text-sm text-destructive">{posts.error.message}</p>
      ) : items.length === 0 ? (
        <EmptyState icon={StickyNote} title="No posts yet" text="Share a photo or a thought to get things started." />
      ) : (
        <div className="space-y-3">
          {items.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {posts.hasNextPage ? (
            <Button
              variant="secondary"
              className="w-full rounded-full"
              disabled={posts.isFetchingNextPage}
              onClick={() => void posts.fetchNextPage()}
            >
              {posts.isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          ) : null}
        </div>
      )}
    </Page>
  );
}
