import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { callingConfigured } from "@/lib/calls.functions";

/** True once the calling service keys are saved. Until then call buttons stay hidden. */
export function useCallingReady(): boolean {
  const check = useServerFn(callingConfigured);
  const { data } = useQuery({ queryKey: ["calls", "configured"], queryFn: () => check(), staleTime: 5 * 60_000, retry: false });
  return data?.configured ?? false;
}
