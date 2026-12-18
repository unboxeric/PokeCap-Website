import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { PAGES_WITH_OWN_SHARE_IMAGE } from "./share-pages";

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
 * its own share title, description and address.
 *
 * The share image: a page with its own `opengraph-image.tsx` file (listed in
 * src/lib/seo/share-pages.ts) gets that file's image, so the helper names no
 * image for it (a named image would override the file). Every other page is
 * given the site's own image, src/app/opengraph-image.tsx, by name: once a
 * page sets `openGraph`, Next.js no longer passes the parent's image down.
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

/** The site's own share image (src/app/opengraph-image.tsx), as Next.js serves it. */
const SITE_SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: siteConfig.shareImageAlt };

export function pageMetadata(input: PageMetadataInput): Metadata {
  const title = fullTitle(input);
  const ownImage = PAGES_WITH_OWN_SHARE_IMAGE.has(input.path);
  const base = {
    siteName: siteConfig.name,
    locale: "en_CA",
    url: input.path,
    title,
    description: input.description,
    ...(ownImage ? {} : { images: [SITE_SHARE_IMAGE] }),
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
    // X/Twitter card: the same image as Open Graph. For a page with its own image file Next.js fills it in.
    twitter: {
      card: "summary_large_image",
      title,
      description: input.description,
      ...(ownImage ? {} : { images: [SITE_SHARE_IMAGE] }),
    },
  };
}
