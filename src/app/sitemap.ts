import type { MetadataRoute } from "next";
import { STATIC_PAGES, isSitemapSlug } from "@/content/site-map";
import { listProductSlugs } from "@/lib/catalog/queries";
import { publicEnv } from "@/lib/env";
import { absoluteUrl } from "@/lib/utils";

/**
 * /sitemap.xml: the list of pages we would like search engines to know about.
 *
 * It holds the fixed pages from src/content/site-map.ts plus one entry per
 * product. Cart, checkout, account and admin pages are left out on purpose
 * (see robots.ts).
 *
 * No clock is read here (no `new Date()`), and the product list comes from a
 * cached reader tagged with the catalogue tag, so the sitemap is prerendered
 * and refreshes when the catalogue does.
 */

/** The most product pages one sitemap lists. A single database request returns at most this many rows. */
const MAX_PRODUCTS = 1000;

async function productSlugs(): Promise<string[]> {
  try {
    return (await listProductSlugs(MAX_PRODUCTS)).filter(isSitemapSlug);
  } catch {
    // If the catalogue cannot be read right now, still serve the fixed pages.
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = publicEnv.siteUrl;
  const slugs = await productSlugs();

  return [
    ...STATIC_PAGES.map((page) => ({
      url: absoluteUrl(page.path, base),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      ...(page.lastModified ? { lastModified: page.lastModified } : {}),
    })),
    ...slugs.map((slug) => ({
      url: absoluteUrl(`/shop/${slug}`, base),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
