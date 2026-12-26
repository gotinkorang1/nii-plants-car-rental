import "server-only";

import { unstable_cache } from "next/cache";

import { retryPublicPageSoon } from "@/lib/cache/public-site";
import { log } from "@/lib/logger";
import { tryGetDb } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { getRuntimeEnvironment } from "@/lib/env/runtime-environment";
import { parseSiteSettingsRecord, type SiteSettings } from "@/lib/settings/schema";

function settingsForCurrentEnvironment(record: Record<string, unknown> = {}) {
  return parseSiteSettingsRecord(record, getRuntimeEnvironment());
}

async function loadSiteSettings(): Promise<SiteSettings> {
  const db = tryGetDb();
  if (!db) {
    return settingsForCurrentEnvironment();
  }

  const rows = await db
    .select({
      key: siteSettings.key,
      value: siteSettings.value,
    })
    .from(siteSettings);

  const record: Record<string, unknown> = {};
  for (const row of rows) {
    record[row.key] = row.value;
  }

  return settingsForCurrentEnvironment(record);
}

async function withDefaultsOnFailure(
  load: () => Promise<SiteSettings>,
): Promise<SiteSettings> {
  try {
    return await load();
  } catch (error) {
    log("error", "Failed to load site settings.", {
      error: error instanceof Error ? error.message : "unknown",
    });
    await retryPublicPageSoon();
    return settingsForCurrentEnvironment();
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return withDefaultsOnFailure(loadSiteSettings);
}

// Failures throw out of the cached function, so defaults are never stored.
const loadCachedSiteSettings = unstable_cache(
  loadSiteSettings,
  ["public-site-settings"],
  { revalidate: 3600 },
);

/**
 * Settings for the header and footer of every public page, booking pages
 * included. Shared so that rendering many pages at once, or a layout beside its
 * page, does not add a database query each time. refreshPublicSite() clears it.
 */
export async function getCachedSiteSettings(): Promise<SiteSettings> {
  return withDefaultsOnFailure(loadCachedSiteSettings);
}
