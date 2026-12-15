import type { MetadataRoute } from "next";
import { disallowedPaths } from "@/content/site-map";
import { publicEnv } from "@/lib/env";
import { absoluteUrl } from "@/lib/utils";

/**
 * /robots.txt: tells search engines which parts of the site to leave alone.
 * The storefront is open; the private areas listed in src/content/site-map.ts
 * are closed.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: disallowedPaths() }],
    sitemap: absoluteUrl("/sitemap.xml", publicEnv.siteUrl),
  };
}
