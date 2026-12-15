import { absoluteUrl } from "@/lib/utils";

/**
 * Structured data (schema.org JSON-LD) for the home page, built only from
 * src/config/site.ts. Pure functions: the page decides where to put them.
 */

/**
 * The parts of siteConfig used here. Typed loosely (plain strings) on purpose,
 * so editing a value in src/config/site.ts can never cause a type error here.
 */
export interface SiteIdentity {
  name: string;
  legalName: string;
  description: string;
  locale: string;
  contact: { email: string };
  social: Record<string, string>;
}

/** Profile links the owner has filled in. Empty ones, and anything that is not an https link, are left out. */
export function socialUrls(social: Record<string, string>): string[] {
  return Object.values(social)
    .map((url) => url.trim())
    .filter((url) => url.startsWith("https://"));
}

export function organizationJsonLd(config: SiteIdentity, siteUrl: string) {
  const profiles = socialUrls(config.social);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": absoluteUrl("/#organization", siteUrl),
    name: config.name,
    ...(config.legalName && config.legalName !== config.name ? { legalName: config.legalName } : {}),
    url: absoluteUrl("/", siteUrl),
    logo: absoluteUrl("/brand/icon-512.png", siteUrl),
    description: config.description,
    email: config.contact.email,
    ...(profiles.length > 0 ? { sameAs: profiles } : {}),
  };
}

export function websiteJsonLd(config: SiteIdentity, siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl("/#website", siteUrl),
    name: config.name,
    url: absoluteUrl("/", siteUrl),
    description: config.description,
    inLanguage: config.locale,
    publisher: { "@id": absoluteUrl("/#organization", siteUrl) },
  };
}
