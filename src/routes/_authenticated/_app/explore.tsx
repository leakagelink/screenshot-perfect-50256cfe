import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Hash, Search, SearchX, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { FollowButton } from "@/components/follow-button";
import { EmptyState, GridSkeleton, ListSkeleton, Page } from "@/components/page-parts";
import { PostCard } from "@/components/post-card";
import { Input } from "@/components/ui/input";
import { UserAvatar, VerifiedBadge } from "@/components/user-avatar";
import { VideoGrid } from "@/components/video-grid";
import {
  creatorsQuery,
  popularPostsQuery,
  searchQuery,
  trendingHashtagsQuery,
  trendingVideosQuery,
  type Profile,
} from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";
import { formatCount, INTERESTS } from "@/lib/rules";

export const Route = createFileRoute("/_authenticated/_app/explore")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q.trim() ? { q: q.slice(0, 60) } : {};
  },
  head: () => ({
    meta: [
      { title: `Explore — ${DEFAULT_BRAND}` },
      { name: "description", content: "Trending videos, creators, hashtags and posts." },
      { property: "og:title", content: `Explore — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Trending videos, creators, hashtags and posts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Explore,
});

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function PersonRow({ person }: { person: Profile }) {
  if (!person.username) return null;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <Link to="/u/$username" params={{ username: person.username }} aria-label={`Open ${person.display_name}`}>
        <UserAvatar person={person} className="size-11" />
      </Link>
      <Link to="/u/$username" params={{ username: person.username }} className="min-w-0">
        <p className="flex items-center gap-1 font-semibold">
          <span className="truncate">{person.display_name || person.username}</span>
          {person.is_verified ? <VerifiedBadge /> : null}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          @{person.username} · {formatCount(person.followers_count)} {person.followers_count === 1 ? "follower" : "followers"}
          {person.is_sample ? " · Sample" : ""}
        </p>
      </Link>
      <FollowButton profileId={person.id} />
    </li>
  );
}

function TagChip({ tag, uses }: { tag: string; uses?: number }) {
  return (
    <Link
      to="/tag/$tag"
      params={{ tag }}
      className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm transition-colors hover:bg-accent"
    >
      <Hash className="size-3.5 text-primary" />
      {tag}
      {uses !== undefined ? <span className="text-xs text-muted-foreground">{formatCount(uses)}</span> : null}
    </Link>
  );
}

function Explore() {
  const { q } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [text, setText] = useState(q ?? "");

  // Keep the search in the address bar, a moment after typing stops.
  useEffect(() => {
    const next = text.trim();
    if (next === (q ?? "")) return;
    const timer = window.setTimeout(() => {
      void navigate({ to: ".", search: next ? { q: next } : {}, replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [text, q, navigate]);

  return (
    <Page>
      <h1 className="sr-only">Explore</h1>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={text}
          placeholder="Search people, videos and hashtags"
          aria-label="Search people, videos and hashtags"
          onChange={(event) => setText(event.target.value)}
          className="h-12 rounded-full pr-11 pl-11"
        />
        {text ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setText("")}
            className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>
      {q ? <SearchResults term={q} /> : <Discover />}
    </Page>
  );
}

function SearchResults({ term }: { term: string }) {
  const { data, isPending } = useQuery(searchQuery(term));
  if (isPending) {
    return (
      <div className="mt-6">
        <ListSkeleton rows={3} />
      </div>
    );
  }
  if (!data || data.people.length + data.videos.length + data.tags.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState icon={SearchX} title="No results" text={`Nothing matched "${term}". Try a different word.`} />
      </div>
    );
  }
  return (
    <>
      {data.tags.length > 0 ? (
        <Section title="Hashtags">
          <div className="flex flex-wrap gap-2">
            {data.tags.map((tag) => (
              <TagChip key={tag} tag={tag} />
            ))}
          </div>
        </Section>
      ) : null}
      {data.people.length > 0 ? (
        <Section title="People">
          <ul className="space-y-2">
            {data.people.map((person) => (
              <PersonRow key={person.id} person={person} />
            ))}
          </ul>
        </Section>
      ) : null}
      {data.videos.length > 0 ? (
        <Section title="Videos">
          <VideoGrid videos={data.videos} />
        </Section>
      ) : null}
    </>
  );
}

function Discover() {
  const hashtags = useQuery(trendingHashtagsQuery);
  const videos = useQuery(trendingVideosQuery);
  const popular = useQuery(creatorsQuery("popular"));
  const fresh = useQuery(creatorsQuery("new"));
  const posts = useQuery(popularPostsQuery);

  return (
    <>
      <Section title="Categories">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {INTERESTS.map((interest) => (
            <Link
              key={interest}
              to="/tag/$tag"
              params={{ tag: interest.toLowerCase() }}
              className="shrink-0 rounded-full bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent"
            >
              {interest}
            </Link>
          ))}
        </div>
      </Section>

      {hashtags.data && hashtags.data.length > 0 ? (
        <Section title="Trending hashtags">
          <div className="flex flex-wrap gap-2">
            {hashtags.data.map((item) => (
              <TagChip key={item.tag} tag={item.tag} uses={item.uses} />
            ))}
          </div>
        </Section>
      ) : null}

      <Section title="Trending videos">
        {videos.isPending ? (
          <GridSkeleton />
        ) : videos.data && videos.data.length > 0 ? (
          <VideoGrid videos={videos.data} />
        ) : (
          <p className="text-sm text-muted-foreground">No videos yet.</p>
        )}
      </Section>

      {popular.data && popular.data.length > 0 ? (
        <Section title="Trending creators">
          <ul className="space-y-2">
            {popular.data.map((person) => (
              <PersonRow key={person.id} person={person} />
            ))}
          </ul>
        </Section>
      ) : null}

      {fresh.data && fresh.data.length > 0 ? (
        <Section title="New on the platform">
          <ul className="space-y-2">
            {fresh.data.map((person) => (
              <PersonRow key={person.id} person={person} />
            ))}
          </ul>
        </Section>
      ) : null}

      <Section
        title="Popular posts"
        action={
          <Link to="/posts" className="text-sm font-semibold text-primary hover:underline">
            See all
          </Link>
        }
      >
        {posts.isPending ? (
          <ListSkeleton rows={2} />
        ) : posts.data && posts.data.length > 0 ? (
          <div className="space-y-3">
            {posts.data.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No posts yet.</p>
        )}
      </Section>
    </>
  );
}
