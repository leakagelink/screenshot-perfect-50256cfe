import { createFileRoute, Link } from "@tanstack/react-router";
import { Compass, Heart, Play, StickyNote, UserRound } from "lucide-react";
import { useEffect, useState } from "react";

import heroImage from "@/assets/samples/sample-thumb1.jpg.asset.json";
import { BrandLockup } from "@/components/brand-mark";
import { LegalLinks } from "@/components/legal-page";
import { Button } from "@/components/ui/button";
import { useBrand } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { BRAND_TAGLINE, DEFAULT_BRAND } from "@/lib/brand";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${DEFAULT_BRAND} — short videos and creator profiles` },
      { name: "description", content: BRAND_TAGLINE },
      { property: "og:title", content: `${DEFAULT_BRAND} — short videos and creator profiles` },
      { property: "og:description", content: BRAND_TAGLINE },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Play, title: "A feed that moves", text: "Full-screen vertical videos with For You, Following and Trending." },
  { icon: StickyNote, title: "Posts too", text: "Share photos and thoughts alongside your videos." },
  { icon: UserRound, title: "Creator profiles", text: "A home for your videos, posts, followers and views." },
  { icon: Compass, title: "Explore", text: "Search people, videos and hashtags, and find new creators." },
];

function Landing() {
  const brand = useBrand();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-brand-gradient opacity-25 blur-3xl"
      />
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <BrandLockup />
        <Button asChild variant="secondary" className="rounded-full">
          {signedIn ? <Link to="/home">Open {brand}</Link> : <Link to="/auth">Sign in</Link>}
        </Button>
      </header>

      <main className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-8 pb-20 lg:grid-cols-[minmax(0,1fr)_auto] lg:pt-16">
        <div>
          <p className="inline-flex rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            Built for creators and the people who follow them
          </p>
          <h1 className="mt-5 text-4xl leading-[1.05] font-extrabold sm:text-6xl">
            Make it. Share it. <span className="text-brand-gradient">Grow with it.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            {brand} brings short videos, posts and creator profiles together, so your audience has one place to
            watch, follow and talk to you.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 rounded-full bg-brand-gradient px-8 text-base shadow-glow">
              {signedIn ? <Link to="/home">Open {brand}</Link> : <Link to="/auth">Create your account</Link>}
            </Button>
            {signedIn ? null : (
              <Button asChild size="lg" variant="ghost" className="h-12 rounded-full px-6 text-base">
                <Link to="/auth">I already have one</Link>
              </Button>
            )}
          </div>

          <ul className="mt-12 grid gap-3 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="rounded-2xl border border-border bg-card p-4">
                <feature.icon className="size-5 text-primary" />
                <h2 className="mt-3 font-semibold">{feature.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{feature.text}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-[280px] rotate-2 rounded-[2.5rem] border border-border bg-card p-2 shadow-glow">
          <div className="relative overflow-hidden rounded-[2rem]">
            <img
              src={heroImage.url}
              alt="A dancer on a neon-lit street, shown as a video in the app"
              width={720}
              height={1280}
              fetchPriority="high"
              className="aspect-[9/16] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-scrim to-transparent p-4 pt-16 text-on-media">
              <p className="text-sm font-semibold">@maya.moves</p>
              <p className="text-xs opacity-90">Rain stopped, session started #dance</p>
            </div>
            <span className="absolute right-3 bottom-24 flex size-10 items-center justify-center rounded-full bg-scrim text-on-media">
              <Heart className="size-5" />
            </span>
          </div>
        </div>
      </main>
      <footer className="relative mx-auto max-w-6xl border-t border-border px-5 py-6">
        <LegalLinks />
      </footer>
    </div>
  );
}
