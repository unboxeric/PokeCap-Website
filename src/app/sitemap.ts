import type { MetadataRoute } from "next";
import { STATIC_PAGES } from "@/content/site-map";
import { publicEnv } from "@/lib/env";
import { absoluteUrl } from "@/lib/utils";

/**
 * /sitemap.xml: the list of pages we would like search engines to know about.
 *
 * The pages come from src/content/site-map.ts. The admin area and its sign-in
 * page are left out on purpose (see robots.ts).
 *
 * No clock is read here (no `new Date()`), so the sitemap is prerendered.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicEnv.siteUrl;

  return STATIC_PAGES.map((page) => ({
    url: absoluteUrl(page.path, base),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    // A page with no date (the schedule) is listed without a <lastmod> line.
    lastModified: page.lastModified,
  }));
}
