import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

/**
 * The metadata every public page needs, built the same way everywhere:
 * title, description, the canonical address and the social-share card.
 *
 *   export const metadata = pageMetadata({
 *     title: "Sell Pokémon cards in Ottawa",
 *     description: "...",
 *     path: "/sell",
 *   });
 *
 * Why a helper: in this version of Next.js a page that sets `openGraph`
 * replaces the root layout's `openGraph` whole, and a page that sets none
 * inherits the home page's share title. Going through here gives each page
 * its own share title, description and address, and keeps the share image.
 */
export interface PageMetadataInput {
  /** Shown in the browser tab and search results. " | PokeCap" is added unless `absoluteTitle` is true. */
  title: string;
  /** One or two sentences, at most about 155 characters. */
  description: string;
  /** The page's own path, for example "/sell". */
  path: string;
  /** Use the title exactly as written (for the home page and other titles that already name PokeCap). */
  absoluteTitle?: boolean;
  /** "article" for guides, "website" for everything else. */
  type?: "website" | "article";
  /** For guides: ISO dates (YYYY-MM-DD) the page was first published and last changed. */
  published?: string;
  updated?: string;
}

/** Longest title (including the " | PokeCap" suffix) and description that search results show in full. */
export const TITLE_LIMIT = 60;
export const DESCRIPTION_LIMIT = 155;

/** The title as it ends up in the page, suffix included. */
export function fullTitle(input: Pick<PageMetadataInput, "title" | "absoluteTitle">): string {
  return input.absoluteTitle ? input.title : `${input.title} | ${siteConfig.name}`;
}

/** The share image is the file src/app/opengraph-image.png, which Next.js serves at this address. */
const SHARE_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: siteConfig.shareImageAlt };

export function pageMetadata(input: PageMetadataInput): Metadata {
  const title = fullTitle(input);
  const base = {
    siteName: siteConfig.name,
    locale: "en_CA",
    url: input.path,
    title,
    description: input.description,
    images: [SHARE_IMAGE],
  };

  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph:
      input.type === "article"
        ? {
            ...base,
            type: "article",
            ...(input.published ? { publishedTime: input.published } : {}),
            ...(input.updated ? { modifiedTime: input.updated } : {}),
          }
        : { ...base, type: "website" },
    twitter: { card: "summary_large_image", title, description: input.description, images: [SHARE_IMAGE.url] },
  };
}
