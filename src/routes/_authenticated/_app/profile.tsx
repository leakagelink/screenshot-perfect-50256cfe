import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { ProfileView } from "@/components/profile-view";
import { useMe } from "@/hooks/use-me";
import { profileQuery } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/_app/profile")({
  head: () => ({
    meta: [
      { title: `Your profile — ${DEFAULT_BRAND}` },
      { name: "description", content: "Your videos, posts, followers and saved items." },
      { property: "og:title", content: `Your profile — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Your videos, posts, followers and saved items." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MyProfile,
});

function MyProfile() {
  const me = useMe();
  const { data } = useQuery(profileQuery(me.profile.username ?? ""));
  return <ProfileView profile={data?.profile ?? me.profile} totalViews={data?.totalViews ?? 0} />;
}
