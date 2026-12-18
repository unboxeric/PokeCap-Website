import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { guideGroups, guidePath, guides } from "@/content/guides/registry";
import { isRealDate } from "@/lib/admin/event-schema";
import { DESCRIPTION_LIMIT, TITLE_LIMIT, fullTitle, pageMetadata } from "@/lib/seo/page-metadata";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  buyingServiceJsonLd,
  organizationId,
  organizationJsonLd,
  websiteJsonLd,
} from "@/lib/seo/structured-data";

/** What search engines and social networks are told about each page. */

const SITE = "https://pokecap.ca";

describe("page metadata", () => {
  const sell = pageMetadata({
    title: "Sell Pokémon cards in Ottawa",
    description: "Tell us what you have and we will reply by email.",
    path: "/sell",
  });

  it("gives the page its own title and description", () => {
    expect(sell.title).toBe("Sell Pokémon cards in Ottawa");
    expect(sell.description).toBe("Tell us what you have and we will reply by email.");
  });

  it("points the canonical address at the page's own path", () => {
    expect(sell.alternates?.canonical).toBe("/sell");
    expect(pageMetadata({ title: "Guides", description: "d", path: "/guides/old-pokemon-cards" }).alternates?.canonical).toBe(
      "/guides/old-pokemon-cards",
    );
  });

  it("gives the share card the page's own title, description and address, not the home page's", () => {
    expect(sell.openGraph).toMatchObject({
      title: "Sell Pokémon cards in Ottawa | PokeCap",
      description: "Tell us what you have and we will reply by email.",
      url: "/sell",
      siteName: "PokeCap",
      locale: "en_CA",
      type: "website",
    });
    expect(sell.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Sell Pokémon cards in Ottawa | PokeCap",
      description: "Tell us what you have and we will reply by email.",
    });
  });

  it("names no share image, so the page's own opengraph-image file is used", () => {
    // An image named here would override src/app/<page>/opengraph-image.tsx.
    expect(sell.openGraph).not.toHaveProperty("images");
    expect(sell.twitter).not.toHaveProperty("images");
    expect(siteConfig.shareImageAlt).not.toBe("");
  });

  it("gives a page without its own image file the site's share image, on both cards", () => {
    const faq = pageMetadata({ title: "Questions", description: "Answers.", path: "/faq" });
    const image = { url: "/opengraph-image", width: 1200, height: 630, alt: siteConfig.shareImageAlt };
    expect(faq.openGraph?.images).toEqual([image]);
    expect(faq.twitter?.images).toEqual([image]);
  });

  it("uses a title exactly as written when asked to, for pages that already name PokeCap", () => {
    const home = pageMetadata({ title: "PokeCap: we buy Pokémon cards", description: "d", path: "/", absoluteTitle: true });
    expect(home.title).toEqual({ absolute: "PokeCap: we buy Pokémon cards" });
    expect(home.openGraph?.title).toBe("PokeCap: we buy Pokémon cards");
    expect(home.twitter?.title).toBe("PokeCap: we buy Pokémon cards");
    expect(home.alternates?.canonical).toBe("/");
  });

  it("works out the title as it ends up in the browser tab", () => {
    expect(fullTitle({ title: "Contact" })).toBe("Contact | PokeCap");
    expect(fullTitle({ title: "PokeCap", absoluteTitle: true })).toBe("PokeCap");
  });

  it("marks a guide as an article with the dates it was published and last changed", () => {
    const guide = pageMetadata({
      title: "Found old cards?",
      description: "d",
      path: "/guides/old-pokemon-cards",
      type: "article",
      published: "2026-12-15",
      updated: "2027-01-20",
    });
    expect(guide.openGraph).toMatchObject({
      type: "article",
      publishedTime: "2026-12-15",
      modifiedTime: "2027-01-20",
      url: "/guides/old-pokemon-cards",
      title: "Found old cards? | PokeCap",
    });
    expect(guide.openGraph).not.toHaveProperty("images");
  });

  it("leaves article dates out when they are not given, rather than sending empty ones", () => {
    const article = pageMetadata({ title: "t", description: "d", path: "/guides/x", type: "article" });
    expect(article.openGraph).toMatchObject({ type: "article" });
    expect(article.openGraph).not.toHaveProperty("publishedTime");
    expect(article.openGraph).not.toHaveProperty("modifiedTime");
  });

  it("does not put article dates on an ordinary page", () => {
    const page = pageMetadata({ title: "t", description: "d", path: "/about", published: "2026-12-15", updated: "2026-12-15" });
    expect(page.openGraph).toMatchObject({ type: "website" });
    expect(page.openGraph).not.toHaveProperty("publishedTime");
    expect(page.openGraph).not.toHaveProperty("modifiedTime");
  });
});

describe("structured data about the business", () => {
  const organization = organizationJsonLd(SITE);

  it("describes PokeCap as an organization, not as a shop people can visit", () => {
    expect(organization["@context"]).toBe("https://schema.org");
    expect(organization["@type"]).toBe("Organization");
    expect(JSON.stringify(organization)).not.toMatch(/LocalBusiness|Store|openingHours|priceRange/);
  });

  it("gives no street address while the config has none", () => {
    expect(siteConfig.location.streetAddress).toBeNull();
    expect(organization.address).toEqual({
      "@type": "PostalAddress",
      addressLocality: "Ottawa",
      addressRegion: "ON",
      addressCountry: "CA",
    });
    expect(organization.address).not.toHaveProperty("streetAddress");
    expect(JSON.stringify(organization)).not.toMatch(/streetAddress|postalCode|telephone/);
  });

  it("says where PokeCap deals with people: Ottawa, and the countries in the config", () => {
    expect(organization.areaServed).toEqual([
      { "@type": "City", name: siteConfig.location.city },
      ...siteConfig.serviceCountries.map((code) => ({ "@type": "Country", name: code })),
    ]);
    expect(organization.areaServed[0]).toEqual({ "@type": "City", name: "Ottawa" });
    expect(organization.areaServed.length).toBe(1 + siteConfig.serviceCountries.length);
  });

  it("uses absolute addresses on the site it is told about", () => {
    expect(organization.url).toBe("https://pokecap.ca/");
    expect(organization["@id"]).toBe("https://pokecap.ca/#organization");
    expect(organization.logo).toBe("https://pokecap.ca/brand/icon-512.png");
    const preview = organizationJsonLd("https://pokecap-git-test.vercel.app");
    expect(preview.url).toBe("https://pokecap-git-test.vercel.app/");
    expect(preview.logo).toBe("https://pokecap-git-test.vercel.app/brand/icon-512.png");
  });

  it("takes its name, description and email address from the config", () => {
    expect(organization).toMatchObject({
      name: siteConfig.name,
      description: siteConfig.description,
      email: siteConfig.contact.email,
    });
  });

  it("lists only real https profile links, and leaves the list out when there are none", () => {
    const profiles = Object.values(siteConfig.social).filter((url) => url.startsWith("https://"));
    if (profiles.length === 0) expect(organization).not.toHaveProperty("sameAs");
    else expect(organization).toMatchObject({ sameAs: profiles });
    expect(JSON.stringify(organization)).not.toContain('""');
  });

  it("invents no ratings, reviews, prices or customer counts", () => {
    const everything = JSON.stringify([organization, websiteJsonLd(SITE), buyingServiceJsonLd(SITE)]);
    expect(everything).not.toMatch(/aggregateRating|review|ratingValue|price|offers|numberOfEmployees|foundingDate/i);
  });

  it("describes the website and names the organization as its publisher", () => {
    expect(websiteJsonLd(SITE)).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": "https://pokecap.ca/#website",
      name: "PokeCap",
      url: "https://pokecap.ca/",
      inLanguage: siteConfig.locale,
      publisher: { "@id": organizationId(SITE) },
    });
  });

  it("describes the buying service on /sell, provided by the same organization in the same area", () => {
    const service = buyingServiceJsonLd(SITE);
    expect(service).toMatchObject({
      "@type": "Service",
      provider: { "@id": "https://pokecap.ca/#organization" },
      url: "https://pokecap.ca/sell",
    });
    expect(service.areaServed).toEqual(organization.areaServed);
  });

  it("copes with a site address that ends in a slash", () => {
    expect(organizationId("https://pokecap.ca/")).toBe("https://pokecap.ca/#organization");
    expect(buyingServiceJsonLd("https://pokecap.ca/").url).toBe("https://pokecap.ca/sell");
  });
});

describe("breadcrumbs", () => {
  const trail = breadcrumbJsonLd(
    [
      { label: "Guides", path: "/guides" },
      { label: "Found old cards?", path: "/guides/old-pokemon-cards" },
    ],
    SITE,
  );

  it("always starts at the home page and numbers the steps from 1, in order", () => {
    expect(trail["@type"]).toBe("BreadcrumbList");
    expect(trail.itemListElement.map((item) => [item.position, item.name])).toEqual([
      [1, "Home"],
      [2, "Guides"],
      [3, "Found old cards?"],
    ]);
  });

  it("gives every step an absolute address", () => {
    expect(trail.itemListElement.map((item) => item.item)).toEqual([
      "https://pokecap.ca/",
      "https://pokecap.ca/guides",
      "https://pokecap.ca/guides/old-pokemon-cards",
    ]);
    for (const item of trail.itemListElement) expect(item["@type"]).toBe("ListItem");
  });

  it("is just the home page for an empty trail", () => {
    expect(breadcrumbJsonLd([], SITE).itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://pokecap.ca/" },
    ]);
  });

  it("does not change the trail it was given", () => {
    const given = [{ label: "About", path: "/about" }];
    breadcrumbJsonLd(given, SITE);
    expect(given).toEqual([{ label: "About", path: "/about" }]);
  });
});

describe("a guide as an article", () => {
  const article = articleJsonLd(
    {
      headline: "What to do with old Pokémon cards",
      description: "Where to start.",
      path: "/guides/old-pokemon-cards",
      published: "2026-12-15",
      updated: "2027-01-20",
    },
    SITE,
  );

  it("carries the dates shown on the page: first published and last changed", () => {
    expect(article.datePublished).toBe("2026-12-15");
    expect(article.dateModified).toBe("2027-01-20");
  });

  it("names the page by its absolute address and PokeCap as author and publisher", () => {
    expect(article).toMatchObject({
      "@type": "Article",
      headline: "What to do with old Pokémon cards",
      description: "Where to start.",
      mainEntityOfPage: { "@type": "WebPage", "@id": "https://pokecap.ca/guides/old-pokemon-cards" },
      author: { "@id": "https://pokecap.ca/#organization" },
      publisher: { "@id": "https://pokecap.ca/#organization" },
      image: "https://pokecap.ca/guides/old-pokemon-cards/opengraph-image",
      inLanguage: siteConfig.locale,
    });
  });

  it("names no made-up person as the author", () => {
    expect(JSON.stringify(article)).not.toContain("Person");
  });
});

describe("every guide in the registry", () => {
  it("has a slug that is unique and safe to put in an address", () => {
    const slugs = guides.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(guidePath(slug)).toBe(`/guides/${slug}`);
    }
  });

  it.each(guides.map((entry) => [entry.slug, entry] as const))(
    "%s: the title fits in a search result once ' | PokeCap' is added",
    (_slug, entry) => {
      const title = fullTitle({ title: entry.title });
      expect(title.endsWith(" | PokeCap")).toBe(true);
      expect(title.length, `"${title}" is ${title.length} characters`).toBeLessThanOrEqual(TITLE_LIMIT);
      expect(entry.title.trim()).toBe(entry.title);
      expect(entry.title).not.toBe("");
    },
  );

  it.each(guides.map((entry) => [entry.slug, entry] as const))(
    "%s: the description fits in a search result",
    (_slug, entry) => {
      expect(
        entry.description.length,
        `the description is ${entry.description.length} characters`,
      ).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
      expect(entry.description.length).toBeGreaterThanOrEqual(50);
      expect(entry.description.trim()).toBe(entry.description);
    },
  );

  it.each(guides.map((entry) => [entry.slug, entry] as const))(
    "%s: the dates are real calendar dates, and it was not changed before it was published",
    (_slug, entry) => {
      expect(isRealDate(entry.published), entry.published).toBe(true);
      expect(isRealDate(entry.updated), entry.updated).toBe(true);
      expect(entry.updated >= entry.published).toBe(true);
    },
  );

  it("has titles and descriptions that differ from guide to guide", () => {
    expect(new Set(guides.map((entry) => entry.title)).size).toBe(guides.length);
    expect(new Set(guides.map((entry) => entry.description)).size).toBe(guides.length);
  });

  it("puts every guide in a group that has a heading, and gives it a page heading and a summary", () => {
    for (const entry of guides) {
      expect(Object.keys(guideGroups), entry.slug).toContain(entry.group);
      expect(entry.heading, entry.slug).not.toBe("");
      expect(entry.summary, entry.slug).not.toBe("");
    }
  });

  it("produces metadata and article data whose dates and addresses agree", () => {
    for (const entry of guides) {
      const path = guidePath(entry.slug);
      const metadata = pageMetadata({
        title: entry.title,
        description: entry.description,
        path,
        type: "article",
        published: entry.published,
        updated: entry.updated,
      });
      const article = articleJsonLd(
        { headline: entry.heading, description: entry.description, path, published: entry.published, updated: entry.updated },
        SITE,
      );
      expect(metadata.alternates?.canonical).toBe(path);
      expect(metadata.openGraph).toMatchObject({ publishedTime: article.datePublished, modifiedTime: article.dateModified });
      expect(article.mainEntityOfPage["@id"]).toBe(`${SITE}${path}`);
    }
  });
});
