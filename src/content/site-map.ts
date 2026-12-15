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
  /** YYYY-MM-DD, only where we genuinely know when the page last changed. */
  lastModified?: string;
}

const policyDate = siteConfig.legal.lastUpdated;

/** Every public page. Adding a new public page? Add its path here. */
export const STATIC_PAGES: readonly StaticPage[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/sell", changeFrequency: "monthly", priority: 0.9 },
  { path: "/buy", changeFrequency: "monthly", priority: 0.8 },
  { path: "/schedule", changeFrequency: "weekly", priority: 0.9 },
  { path: "/guides", changeFrequency: "monthly", priority: 0.7 },
  ...guides.map(
    (entry): StaticPage => ({
      path: guidePath(entry.slug),
      changeFrequency: "yearly",
      priority: 0.6,
      lastModified: entry.updated,
    }),
  ),
  { path: "/condition-guide", changeFrequency: "monthly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.6 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5 },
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
