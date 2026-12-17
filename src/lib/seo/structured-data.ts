import { siteConfig } from "@/config/site";
import { absoluteUrl } from "@/lib/utils";

/**
 * Structured data (schema.org JSON-LD) builders. Pure functions over our own
 * config and content: never pass anything a visitor typed or anything read
 * from the database. Render the result with <JsonLd> (src/components/content/json-ld.tsx).
 */

export interface Crumb {
  /** Text shown in the breadcrumb. */
  label: string;
  /** The page's path, for example "/guides". */
  path: string;
}

/** The square logo search engines may show beside PokeCap's name. */
const LOGO_PATH = "/brand/icon-512.png";

/** The address every structured-data block uses to point at "the business". */
export function organizationId(siteUrl: string): string {
  return `${absoluteUrl("/", siteUrl)}#organization`;
}

/**
 * A short mention of PokeCap for other blocks: an article's author and
 * publisher, the provider of a service. Search engines read structured data
 * one page at a time, and the full Organization block is only on the home
 * page, so the mention carries its own type and name as well as the address.
 */
export function organizationRef(siteUrl: string) {
  return {
    "@type": "Organization",
    "@id": organizationId(siteUrl),
    name: siteConfig.name,
    url: absoluteUrl("/", siteUrl),
  };
}

/**
 * PokeCap as an Organization based in Ottawa.
 *
 * It is deliberately NOT a LocalBusiness with a street address: there is no
 * shop to visit, and inventing an address is both untrue and against search
 * engines' rules. A street address is added only if the config has one.
 */
export function organizationJsonLd(siteUrl: string) {
  const { location, social, contact } = siteConfig;
  const sameAs = Object.values(social).filter((url) => url.startsWith("https://"));
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId(siteUrl),
    name: siteConfig.name,
    url: absoluteUrl("/", siteUrl),
    logo: absoluteUrl(LOGO_PATH, siteUrl),
    description: siteConfig.description,
    email: contact.email,
    address: {
      "@type": "PostalAddress",
      ...(location.streetAddress ? { streetAddress: location.streetAddress } : {}),
      addressLocality: location.city,
      addressRegion: location.regionCode,
      addressCountry: location.countryCode,
    },
    areaServed: [
      { "@type": "City", name: location.city },
      ...siteConfig.serviceCountries.map((code) => ({ "@type": "Country", name: code })),
    ],
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function websiteJsonLd(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${absoluteUrl("/", siteUrl)}#website`,
    name: siteConfig.name,
    url: absoluteUrl("/", siteUrl),
    inLanguage: siteConfig.locale,
    publisher: { "@id": organizationId(siteUrl) },
  };
}

/** A breadcrumb trail. Always starts at the home page; pass the rest in order. */
export function breadcrumbJsonLd(trail: readonly Crumb[], siteUrl: string) {
  const all: Crumb[] = [{ label: "Home", path: "/" }, ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      item: absoluteUrl(crumb.path, siteUrl),
    })),
  };
}

export interface ArticleInput {
  headline: string;
  description: string;
  path: string;
  /** YYYY-MM-DD: real dates, the same ones shown on the page. */
  published: string;
  updated: string;
}

/** A guide page. Written and published by PokeCap. */
export function articleJsonLd(article: ArticleInput, siteUrl: string) {
  const url = absoluteUrl(article.path, siteUrl);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.headline,
    description: article.description,
    datePublished: article.published,
    dateModified: article.updated,
    inLanguage: siteConfig.locale,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: organizationRef(siteUrl),
    publisher: { ...organizationRef(siteUrl), logo: absoluteUrl(LOGO_PATH, siteUrl) },
    // The guide's own share image (src/app/guides/<slug>/opengraph-image.tsx).
    image: absoluteUrl(`${article.path.replace(/\/+$/, "")}/opengraph-image`, siteUrl),
  };
}

/** The service PokeCap offers, for the /sell page. */
export function buyingServiceJsonLd(siteUrl: string) {
  const { location } = siteConfig;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Buying Pokémon cards and collections",
    serviceType: "Trading card buyer",
    provider: organizationRef(siteUrl),
    areaServed: [
      { "@type": "City", name: location.city },
      ...siteConfig.serviceCountries.map((code) => ({ "@type": "Country", name: code })),
    ],
    url: absoluteUrl("/sell", siteUrl),
  };
}

export interface ItemListEntry {
  name: string;
  path: string;
}

/** A list of pages in the order shown, for example the guides on /guides. */
export function itemListJsonLd(name: string, items: readonly ItemListEntry[], siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path, siteUrl),
    })),
  };
}
