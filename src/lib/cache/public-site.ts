import "server-only";

import { revalidatePath, unstable_cache } from "next/cache";

const DEGRADED_REVALIDATE_SECONDS = 60;

const degradedMarker = unstable_cache(async () => true, ["public-degraded"], {
  revalidate: DEGRADED_REVALIDATE_SECONDS,
});

/**
 * Public pages are cached for an hour and most public reads fall back to
 * defaults when a query fails. Call this from those failure paths so a page
 * built from fallback data is retried within a minute, not kept for the hour:
 * Next.js uses the lowest revalidate time read while rendering a route.
 */
export async function retryPublicPageSoon(): Promise<void> {
  try {
    await degradedMarker();
  } catch {
    // Outside a Next.js render (unit tests, scripts) there is no page to age.
  }
}

/**
 * Refreshes every public page after staff change something visitors can see.
 * Fleet, settings and stories each appear on several pages (cards, related
 * models, header, footer, sitemap), so the whole tree is marked stale. Pages
 * rebuild only when next visited.
 */
export function refreshPublicSite(): void {
  revalidatePath("/", "layout");
}
