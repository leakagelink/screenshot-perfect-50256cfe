import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { RouteError, RouteNotFound } from "@/components/page-parts";
import { ProfileView } from "@/components/profile-view";
import { profileQuery } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/_app/u/$username")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(profileQuery(params.username));
    if (!data) throw notFound();
    return { name: data.profile.display_name || params.username, bio: data.profile.bio };
  },
  head: ({ loaderData, params }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} (@${params.username}) — ${DEFAULT_BRAND}` },
          { name: "description", content: loaderData.bio || `${loaderData.name} on ${DEFAULT_BRAND}.` },
          { property: "og:title", content: `${loaderData.name} (@${params.username}) — ${DEFAULT_BRAND}` },
          { property: "og:description", content: loaderData.bio || `${loaderData.name} on ${DEFAULT_BRAND}.` },
          { property: "og:type", content: "profile" },
          { name: "twitter:card", content: "summary" },
        ]
      : [{ title: `Profile — ${DEFAULT_BRAND}` }, { name: "robots", content: "noindex" }],
  }),
  errorComponent: RouteError,
  notFoundComponent: () => <RouteNotFound what="profile" />,
  component: UserProfile,
});

function UserProfile() {
  const { username } = Route.useParams();
  const { data } = useSuspenseQuery(profileQuery(username));
  if (!data) return <RouteNotFound what="profile" />;
  return <ProfileView profile={data.profile} totalViews={data.totalViews} />;
}
