import { buildCustomRoute } from "next/dist/lib/build-custom-route";
import { describe, expect, it } from "vitest";
import {
  PICTURE_CACHE_CONTROL,
  PICTURE_FOLDERS,
  pictureCacheHeaderRules,
} from "@/lib/observability/picture-cache-headers";
import { securityHeaderRules } from "@/lib/observability/security-headers";

/** How long browsers may keep the pictures in public/ (src/lib/observability/picture-cache-headers.ts). */

const rules = pictureCacheHeaderRules({ isDev: false });

/**
 * True when one of the rules would be applied to `pathname`. buildCustomRoute
 * is what `next build` uses to turn each rule's source into the pattern in
 * routes-manifest.json, which `next start` and Vercel match addresses against,
 * so this checks the real matching rather than how the source looks.
 */
function covers(pathname: string, sources: readonly string[] = rules.map((rule) => rule.source)): boolean {
  return sources.some((source) => new RegExp(buildCustomRoute("header", { source, headers: [] }).regex).test(pathname));
}

/** Files that are in public/ today, one or two from each folder. */
const PICTURES = [
  "/media/photos/orange-sunrise-reflection.webp",
  "/media/videos/waterfall-drift-1080.mp4",
  "/media/videos/waterfall-drift-poster.webp",
  "/cards/charizard-ex-151.webp",
  "/cards/graded/shining-charizard-neo-destiny-psa-8.webp",
  "/products/booster-packs.webp",
];

describe("how long browsers may keep the pictures in public/", () => {
  it("lets a browser keep each file for a week, then show it for one more day while it checks for a newer one", () => {
    expect(PICTURE_CACHE_CONTROL).toBe("public, max-age=604800, stale-while-revalidate=86400");
  });

  it("covers the scenery, card photo and sealed product folders, and sends only Cache-Control there", () => {
    expect([...PICTURE_FOLDERS]).toEqual(["/media", "/cards", "/products"]);
    expect(rules.map((rule) => rule.source)).toEqual(["/media/:path*", "/cards/:path*", "/products/:path*"]);
    for (const rule of rules) {
      expect(rule.headers).toEqual([{ key: "Cache-Control", value: PICTURE_CACHE_CONTROL }]);
    }
  });

  it.each(PICTURES)("applies to %s", (pathname) => {
    expect(covers(pathname)).toBe(true);
  });

  it.each([
    "/",
    "/sell",
    "/credits",
    "/guides/graded-pokemon-cards",
    "/admin/media",
    // next/image's own address: Next.js sets its header from the original file's.
    "/_next/image",
    // Imported pictures already get a hashed name and a year-long cache from Next.js.
    "/_next/static/media/pokecap-wordmark.0a1b2c3d.webp",
    // Remade under the same names by `npm run brand:assets`.
    "/brand/icon-512.png",
    "/mediakit.webp",
    "/cardshow",
    "/products-guide",
  ])("does not apply to %s", (pathname) => {
    expect(covers(pathname)).toBe(false);
  });

  it("never reaches the API, sign-in or admin, which must stay out of every cache", () => {
    for (const pathname of ["/api/contact", "/sign-in", "/sign-in/factor-one", "/admin", "/admin/schedule"]) {
      expect(covers(pathname), pathname).toBe(false);
    }
  });

  it("is the only rule that sets Cache-Control on a picture, so no security rule's no-store fights it", () => {
    const setsCacheControl = securityHeaderRules({ isDev: false })
      .filter((rule) => rule.headers.some((header) => header.key === "Cache-Control"))
      .map((rule) => rule.source);
    // The private routes do set it (to "no-store"), so this compares against something real.
    expect(setsCacheControl).not.toEqual([]);
    for (const pathname of PICTURES) {
      expect(covers(pathname, setsCacheControl), pathname).toBe(false);
    }
  });

  it("sends nothing under `next dev`, so a swapped picture shows up on the next reload", () => {
    expect(pictureCacheHeaderRules({ isDev: true })).toEqual([]);
  });
});
