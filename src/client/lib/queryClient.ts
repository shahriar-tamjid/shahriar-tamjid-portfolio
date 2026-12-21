import { QueryClient } from "@tanstack/react-query";
import { fetchBootstrap } from "@/lib/api";

export const BOOTSTRAP_QUERY_KEY = ["bootstrap"] as const;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/** Start the bootstrap request as early as possible (called from main.tsx). */
export function prefetchBootstrap() {
  return queryClient.prefetchQuery({
    queryKey: BOOTSTRAP_QUERY_KEY,
    queryFn: fetchBootstrap,
  });
}
