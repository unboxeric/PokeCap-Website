import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { GuideTableData } from "@/components/guides/guide-table";
import * as fakes from "@/content/guides/spot-a-fake-pokemon-card";
import * as japanese from "@/content/guides/japanese-pokemon-cards";
import * as sealed from "@/content/guides/sealed-pokemon-product";
import * as store from "@/content/guides/store-and-ship-pokemon-cards";
import { guide, guidePath, guides } from "@/content/guides/registry";
import { blocksToPlainText, isInternalHref, isLink, type Block, type ContentSection } from "@/content/rich-text";
import { STATIC_PAGES } from "@/content/site-map";
import { PAGES_WITH_OWN_SHARE_IMAGE } from "@/lib/seo/share-pages";

/**
 * The three guides added on 2026-12-16: fakes, Japanese cards and sealed
 * product. These check the things a typo or a careless edit would break:
 * the registry entry, the page files, the links, and the house rules on
 * honest copy (no prices, no percentages, no invented numbers).
 */

interface GuideContent {
  lede: string;
  sections: readonly ContentSection[];
  sell: { id: string; heading: string; blocks: readonly Block[] };
  sectionOrder: readonly Pick<ContentSection, "id" | "title">[];
  table: GuideTableData;
}

const NEW_GUIDES: Record<string, GuideContent> = {
  "spot-a-fake-pokemon-card": { ...fakes, table: fakes.checksTable },
  "japanese-pokemon-cards": { ...japanese, table: japanese.differencesTable },
  "sealed-pokemon-product": { ...sealed, table: sealed.productsTable },
};

const slugs = Object.keys(NEW_GUIDES);

function allBlocks(content: GuideContent): Block[] {
  return [...content.sections.flatMap((section) => section.blocks), ...content.sell.blocks];
}

function hrefsOf(content: GuideContent): string[] {
  return allBlocks(content).flatMap((block) => {
    const lines = block.type === "list" ? block.items : [block.line];
    return lines.flatMap((line) => line.filter(isLink).map((span) => span.href));
  });
}

function allText(content: GuideContent): string {
  return [
    content.lede,
    blocksToPlainText(allBlocks(content)),
    ...content.sections.map((section) => section.title),
    content.sell.heading,
    content.table.caption,
    ...content.table.columns,
    ...content.table.rows.flat(),
  ].join(" ");
}

/** Tests run from the repository root. */
const appDir = (path: string) => join(process.cwd(), "src/app", path);

describe.each(slugs)("guide %s", (slug) => {
  const content = NEW_GUIDES[slug]!;

  it("is in the registry, the sitemap and the share images", () => {
    expect(() => guide(slug)).not.toThrow();
    expect(STATIC_PAGES.map((page) => page.path)).toContain(guidePath(slug));
    expect(PAGES_WITH_OWN_SHARE_IMAGE.has(guidePath(slug))).toBe(true);
  });

  it("has a page file and a share image file", () => {
    expect(existsSync(appDir(`${guidePath(slug)}/page.tsx`))).toBe(true);
    expect(existsSync(appDir(`${guidePath(slug)}/opengraph-image.tsx`))).toBe(true);
  });

  it("has unique section ids, and lists every section in 'On this page'", () => {
    const ids = content.sectionOrder.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([...content.sections.map((section) => section.id), content.sell.id]);
  });

  it("links to the sell form and to at least one other guide", () => {
    const hrefs = hrefsOf(content);
    expect(hrefs).toContain("/sell");
    expect(hrefs.some((href) => href.startsWith("/guides/"))).toBe(true);
  });

  it("only links to pages that exist", () => {
    const known = new Set(STATIC_PAGES.map((page) => page.path));
    for (const href of hrefsOf(content).filter(isInternalHref)) {
      expect(known, href).toContain(href.split("#")[0]);
    }
  });

  it("points every #anchor link at a section that exists", () => {
    // Section ids of the guides the new ones link into with an anchor.
    const sectionIds: Record<string, readonly string[]> = {
      [guidePath("store-and-ship-pokemon-cards")]: store.sections.map((section) => section.id),
      ...Object.fromEntries(slugs.map((other) => [guidePath(other), NEW_GUIDES[other]!.sectionOrder.map((entry) => entry.id)])),
    };
    for (const href of hrefsOf(content).filter((value) => value.includes("#"))) {
      const [path, anchor] = href.split("#") as [string, string];
      expect(sectionIds[path], href).toBeDefined();
      expect(sectionIds[path], href).toContain(anchor);
    }
  });

  it("promises no prices, percentages or payouts", () => {
    const text = allText(content);
    expect(text).not.toMatch(/\$|%|\bCAD\b|\bUSD\b|per cent|percent/i);
    expect(text).not.toMatch(/guarantee|best price|top dollar/i);
  });

  it("has a table whose rows match its columns", () => {
    for (const row of content.table.rows) {
      expect(row).toHaveLength(content.table.columns.length);
    }
  });
});

describe("the fakes guide", () => {
  it("never tells the reader to damage a card", () => {
    const text = allText(NEW_GUIDES["spot-a-fake-pokemon-card"]!);
    expect(text).toMatch(/Do not rip, bend or crease a card/);
    expect(text).not.toMatch(/\btry (ripping|tearing|bending|burning)\b/i);
  });
});

it("all guide slugs stay unique with the new ones added", () => {
  const all = guides.map((entry) => entry.slug);
  expect(new Set(all).size).toBe(all.length);
});
