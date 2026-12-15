import { siteConfig } from "@/config/site";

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

/** Every fixed public page. Adding a new public page? Add its path here. */
export const STATIC_PAGES: readonly StaticPage[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/shop", changeFrequency: "daily", priority: 0.9 },
  { path: "/sell", changeFrequency: "monthly", priority: 0.7 },
  { path: "/condition-guide", changeFrequency: "monthly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.6 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.5 },
  { path: "/shipping-returns", changeFrequency: "monthly", priority: 0.5, lastModified: policyDate },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2, lastModified: policyDate },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2, lastModified: policyDate },
];

/**
 * Areas kept out of search results: they are behind sign-in or different for
 * every shopper. (robots.txt is a request to well-behaved crawlers, not a
 * lock. The pages themselves check who is allowed in.)
 */
export const PRIVATE_PATHS = ["/admin", "/account", "/api", "/cart", "/checkout", "/sign-in", "/sign-up"] as const;

/** robots.txt "Disallow" lines: the bare path covers the page itself, the trailing slash everything inside it. */
export function disallowedPaths(paths: readonly string[] = PRIVATE_PATHS): string[] {
  return paths.flatMap((path) => [path, `${path}/`]);
}

/** Product slugs are lowercase words and hyphens; anything else is left out of the sitemap rather than trusted. */
export function isSitemapSlug(slug: string): boolean {
  return slug.length <= 96 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}
