import { useQuery } from "@tanstack/react-query";
import { fetchBootstrap } from "@/lib/api";
import { BOOTSTRAP_QUERY_KEY } from "@/lib/queryClient";
import type { BootstrapDTO } from "@shared/schemas";
import { defaultCopy, type PageCopyKey } from "@shared/copy-defaults";

/** Query state for the public bootstrap payload. */
export function useBootstrap() {
  return useQuery({
    queryKey: BOOTSTRAP_QUERY_KEY,
    queryFn: fetchBootstrap,
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

/**
 * Bootstrap data, guaranteed present. Only call inside the root layout,
 * which waits for the bootstrap request before rendering pages.
 */
export function useBootstrapData(): BootstrapDTO {
  const { data } = useBootstrap();
  if (!data) {
    throw new Error("Bootstrap data is not loaded yet.");
  }
  return data;
}

/**
 * Typed lookup for editable page copy. Falls back to the compiled-in default
 * when a key is missing, so a missing row never breaks the UI.
 */
export function useCopy(): (key: PageCopyKey) => string {
  const { data } = useBootstrap();
  const copy = data?.copy ?? {};
  return (key: PageCopyKey) => copy[key] ?? defaultCopy(key);
}
