import { useQuery, useSuspenseQuery } from "@tanstack/react-query";

import { meQuery, settingsQuery, type Me, type Profile } from "@/lib/api";
import { DEFAULT_BRAND } from "@/lib/brand";

/** The signed-in, onboarded member. Only for screens inside the app shell, whose gate loads it first. */
export function useMe(): Omit<Me, "profile"> & { profile: Profile } {
  const { data } = useSuspenseQuery(meQuery);
  if (!data.profile) throw new Error("Profile not found");
  return { ...data, profile: data.profile };
}

/** The app name set in admin settings, with the built-in name until it loads. */
export function useBrand(): string {
  const { data } = useQuery(settingsQuery);
  return data?.brandName ?? DEFAULT_BRAND;
}
