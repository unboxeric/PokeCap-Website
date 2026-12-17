import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { guidePath, guides } from "@/content/guides/registry";
import { serializeJsonLd } from "@/content/json-ld";
import robots from "@/app/robots";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  buyingServiceJsonLd,
  itemListJsonLd,
  organizationJsonLd,
  websiteJsonLd,
} from "@/lib/seo/structured-data";
import { SHARE_PAGES, guideSharePage } from "@/lib/seo/share-pages";

const SITE = "https://pokecap.ca";

describe("JSON-LD output", () => {
  it("escapes '<' so our own text can never close the <script> tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>", note: "a & b > c" });
    expect(out).not.toContain("<");
    expect(out).not.toContain(">");
    expect(out).not.toContain("&");
    // ...and still reads back as exactly the same data.
    expect(JSON.parse(out)).toEqual({ name: "</script><script>alert(1)</script>", note: "a & b > c" });
  });

  const blocks = {
    organization: organizationJsonLd(SITE),
    website: websiteJsonLd(SITE),
    breadcrumb: breadcrumbJsonLd([{ label: "Guides", path: "/guides" }], SITE),
    service: buyingServiceJsonLd(SITE),
    itemList: itemListJsonLd("Guides", [{ name: "One", path: "/guides/one" }], SITE),
    article: articleJsonLd(
      { headline: "H", description: "D", path: "/guides/one", published: "2026-12-15", updated: "2026-12-15" },
      SITE,
    ),
  };

  it.each(Object.entries(blocks))("%s survives serialising and has a schema.org context and type", (_name, block) => {
    const parsed = JSON.parse(serializeJsonLd(block)) as Record<string, unknown>;
    expect(parsed["@context"]).toBe("https://schema.org");
    expect(typeof parsed["@type"]).toBe("string");
  });

  it("describes the buying service with a name, a provider and an area", () => {
    expect(blocks.service).toMatchObject({
      "@type": "Service",
      provider: { "@id": `${SITE}/#organization` },
      url: `${SITE}/sell`,
    });
    expect(blocks.service.name).not.toBe("");
    expect(blocks.service.areaServed.length).toBeGreaterThan(0);
  });

  // Search engines read one page at a time, and the full Organization block is only on the home page.
  it("names PokeCap in full wherever another block points at the business", () => {
    for (const who of [blocks.article.author, blocks.article.publisher, blocks.service.provider]) {
      expect(who).toMatchObject({
        "@type": "Organization",
        "@id": `${SITE}/#organization`,
        name: siteConfig.name,
        url: `${SITE}/`,
      });
    }
    expect(blocks.article.publisher).toMatchObject({ logo: `${SITE}/brand/icon-512.png` });
  });

  it("numbers an item list from 1 with absolute addresses", () => {
    const list = itemListJsonLd(
      "Guides",
      guides.map((entry) => ({ name: entry.heading, path: guidePath(entry.slug) })),
      SITE,
    );
    expect(list.numberOfItems).toBe(guides.length);
    list.itemListElement.forEach((item, index) => {
      expect(item.position).toBe(index + 1);
      expect(item.url.startsWith(`${SITE}/guides/`)).toBe(true);
    });
  });

  it("points an article at its own share image", () => {
    expect(blocks.article.image).toBe(`${SITE}/guides/one/opengraph-image`);
  });
});

describe("share images", () => {
  it("has a title and alt text for every page with its own image", () => {
    for (const page of [...Object.values(SHARE_PAGES), ...guides.map((entry) => guideSharePage(entry.slug))]) {
      expect(page.title).not.toBe("");
      expect(page.alt).toContain(page.title);
      expect(page.alt).toContain(siteConfig.name);
    }
  });
});

describe("robots.txt", () => {
  it("points at the sitemap and keeps crawlers out of the private areas", () => {
    const result = robots();
    expect(String(result.sitemap)).toMatch(/\/sitemap\.xml$/);
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const disallow = rules.flatMap((rule) => rule.disallow ?? []);
    for (const path of ["/admin", "/sign-in", "/api"]) expect(disallow).toContain(path);
  });
});

describe("search engine verification", () => {
  it("starts empty, so no verification tag is added until the owner pastes a code", () => {
    expect(siteConfig.searchVerification).toEqual({ google: null, bing: null });
  });
});
