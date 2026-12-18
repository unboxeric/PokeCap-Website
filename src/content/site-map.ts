import { siteConfig } from "@/config/site";
import { guidePath, guides } from "./guides/registry";

/**
 * Which pages search engines are told about (sitemap.xml) and which they are
 * asked to leave alone (robots.txt). Plain data, kept apart from the two
 * route files so it can be unit tested.
 */

export type ChangeFrequency = "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";

export interface StaticPage {
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  /**
   * YYYY-MM-DD: the day the page's words last really changed. Search engines
   * use it to decide when to look again, so change it when you edit a page,
   * and not otherwise. Left out for a page whose content comes from the
   * database (the schedule): no date written here could stay true, and a page
   * without one is simply listed with no date.
   */
  lastModified?: string;
}

/** The day these pages went up. A page that has changed since gets its own date below. */
const LAUNCHED = "2026-12-15";

const policyDate = siteConfig.legal.lastUpdated;

/** The latest of some YYYY-MM-DD dates (they sort as plain text). */
function latest(dates: readonly string[]): string {
  return [...dates].sort().at(-1) ?? LAUNCHED;
}

/** The day the hub's own words (its intro lines and the five-step infographic) last changed. */
const GUIDES_HUB_EDITED = "2026-12-18";

/** The guides hub changes whenever a guide is added or changed, or its own words are. */
const guidesUpdated = latest([LAUNCHED, GUIDES_HUB_EDITED, ...guides.map((entry) => entry.updated)]);

/** Every public page. Adding a new public page? Add its path here. */
export const STATIC_PAGES: readonly StaticPage[] = [
  { path: "/", changeFrequency: "weekly", priority: 1, lastModified: "2026-12-17" },
  { path: "/sell", changeFrequency: "monthly", priority: 0.9, lastModified: "2026-12-17" },
  { path: "/buy", changeFrequency: "monthly", priority: 0.8, lastModified: "2026-12-17" },
  // No date: the owner changes the shows in the admin area, and past shows drop off by themselves.
  { path: "/schedule", changeFrequency: "weekly", priority: 0.9 },
  { path: "/guides", changeFrequency: "monthly", priority: 0.7, lastModified: guidesUpdated },
  ...guides.map(
    (entry): StaticPage => ({
      path: guidePath(entry.slug),
      changeFrequency: "yearly",
      priority: 0.6,
      lastModified: entry.updated,
    }),
  ),
  { path: "/condition-guide", changeFrequency: "monthly", priority: 0.6, lastModified: "2026-12-17" },
  { path: "/faq", changeFrequency: "monthly", priority: 0.6, lastModified: "2026-12-17" },
  { path: "/about", changeFrequency: "monthly", priority: 0.5, lastModified: "2026-12-17" },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5, lastModified: "2026-12-17" },
  { path: "/credits", changeFrequency: "yearly", priority: 0.2, lastModified: "2026-12-17" },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2, lastModified: policyDate },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2, lastModified: policyDate },
];

/**
 * Areas kept out of search results: the owner's admin area, its sign-in page
 * and the site's internal addresses. (robots.txt is a request to well-behaved
 * crawlers, not a lock. The admin pages themselves check who is allowed in.)
 */
export const PRIVATE_PATHS = ["/admin", "/api", "/sign-in"] as const;

/** robots.txt "Disallow" lines: the bare path covers the page itself, the trailing slash everything inside it. */
export function disallowedPaths(paths: readonly string[] = PRIVATE_PATHS): string[] {
  return paths.flatMap((path) => [path, `${path}/`]);
}
