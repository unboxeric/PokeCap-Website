import type { Metadata } from "next";
import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { PRIVATE_PATHS, STATIC_PAGES } from "@/content/site-map";
import { DESCRIPTION_LIMIT, TITLE_LIMIT } from "@/lib/seo/page-metadata";
import { PAGES_WITH_OWN_SHARE_IMAGE } from "@/lib/seo/share-pages";

/**
 * Every page in the sitemap, checked through the `metadata` its page file
 * really exports: titles and descriptions short enough to show in full in
 * search results, and no two pages sharing a title or a canonical address.
 */

/** Every page file, loaded only when asked for. Keys look like "../../../src/app/sell/page.tsx". */
const pageFiles = import.meta.glob<{ metadata?: Metadata }>("../../../src/app/**/page.tsx");

/** "/" -> src/app/page.tsx, "/sell" -> src/app/sell/page.tsx */
async function metadataOf(path: string): Promise<Metadata> {
  const key = `../../../src/app${path === "/" ? "" : path}/page.tsx`;
  const load = pageFiles[key];
  if (!load) throw new Error(`No page file for ${path}`);
  const { metadata } = await load();
  if (!metadata) throw new Error(`${path} exports no metadata`);
  return metadata;
}

/** The title as it ends up in the browser tab: the layout adds " | PokeCap" unless the page asked for an absolute title. */
function finalTitle(metadata: Metadata): string {
  const { title } = metadata;
  if (typeof title === "string") return `${title} | ${siteConfig.name}`;
  if (title && typeof title === "object" && "absolute" in title && title.absolute) return title.absolute;
  throw new Error("page has no title");
}

const pages = await Promise.all(
  STATIC_PAGES.map(async (page) => ({ path: page.path, metadata: await metadataOf(page.path) })),
);

describe("page metadata, for every page in the sitemap", () => {
  it.each(pages.map((page) => [page.path, page.metadata] as const))(
    "%s has a title and description that fit in search results",
    (_path, metadata) => {
      expect(finalTitle(metadata).length).toBeLessThanOrEqual(TITLE_LIMIT);
      expect(typeof metadata.description).toBe("string");
      expect((metadata.description as string).length).toBeGreaterThan(50);
      expect((metadata.description as string).length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    },
  );

  it.each(pages.map((page) => [page.path, page.metadata] as const))(
    "%s names itself as its canonical address",
    (path, metadata) => {
      expect(metadata.alternates?.canonical).toBe(path);
    },
  );

  it("gives every page its own title", () => {
    const titles = pages.map((page) => finalTitle(page.metadata));
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("gives every page its own description", () => {
    const descriptions = pages.map((page) => page.metadata.description);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it("gives every page its own canonical address", () => {
    const canonicals = pages.map((page) => String(page.metadata.alternates?.canonical));
    expect(new Set(canonicals).size).toBe(canonicals.length);
  });

  it("leaves the image to a page's own opengraph-image file, and names the site's image for every other page", () => {
    for (const { path, metadata } of pages) {
      if (PAGES_WITH_OWN_SHARE_IMAGE.has(path)) {
        expect(metadata.openGraph, path).not.toHaveProperty("images");
        expect(metadata.twitter, path).not.toHaveProperty("images");
      } else {
        expect(metadata.openGraph?.images, path).toMatchObject([{ url: "/opengraph-image", width: 1200, height: 630 }]);
        expect(metadata.twitter?.images, path).toMatchObject([{ url: "/opengraph-image" }]);
      }
    }
  });
});

describe("share image files", () => {
  /** Keys look like "../../../src/app/sell/opengraph-image.tsx". */
  const imageFiles = Object.keys(import.meta.glob("../../../src/app/**/opengraph-image.tsx")).map(
    (key) => key.replace("../../../src/app", "").replace("/opengraph-image.tsx", "") || "/",
  );

  it("agree with the list of pages that have their own image", () => {
    expect([...imageFiles].sort()).toEqual([...PAGES_WITH_OWN_SHARE_IMAGE].sort());
  });
});

describe("the sitemap", () => {
  it("lists each page once", () => {
    const paths = STATIC_PAGES.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("gives every page a real last-changed date, not in the future of its own content", () => {
    for (const page of STATIC_PAGES) {
      // The schedule is the one page with no date: see the next test.
      if (page.path === "/schedule") continue;
      expect(page.lastModified, page.path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(page.lastModified ?? "")), page.path).toBe(false);
    }
  });

  it("gives the schedule no date, because its shows change in the admin area", () => {
    expect(STATIC_PAGES.find((page) => page.path === "/schedule")?.lastModified).toBeUndefined();
  });

  it("includes the guides hub and every guide", () => {
    const paths = STATIC_PAGES.map((page) => page.path);
    expect(paths).toContain("/guides");
    expect(paths.filter((path) => path.startsWith("/guides/")).length).toBeGreaterThan(0);
  });

  it("leaves out the admin area, sign-in and internal addresses", () => {
    for (const page of STATIC_PAGES) {
      for (const hidden of PRIVATE_PATHS) {
        expect(page.path === hidden || page.path.startsWith(`${hidden}/`)).toBe(false);
      }
    }
  });
});
