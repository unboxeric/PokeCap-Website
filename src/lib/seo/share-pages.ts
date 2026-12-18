import { siteConfig } from "@/config/site";
import { buyHeading } from "@/content/buy";
import { guide, guidePath, guides } from "@/content/guides/registry";

/**
 * The words on each page's own share image, and the matching description
 * for screen readers (the image's alt text). Pages not listed here share the
 * site's own image (src/app/opengraph-image.tsx).
 *
 * The titles repeat each page's main heading, so the shared card and the page
 * someone lands on say the same thing.
 */
export interface SharePage {
  title: string;
  alt: string;
}

function card(title: string): SharePage {
  return { title, alt: `${title}. ${siteConfig.shareImageAlt}` };
}

export const SHARE_PAGES = {
  "/sell": card("Sell your Pokémon cards in Ottawa"),
  "/buy": card(buyHeading),
  "/schedule": card("Card show schedule: where our table is next"),
  "/guides": card("Pokémon card guides"),
  "/condition-guide": card("Pokémon card condition guide"),
} as const satisfies Record<string, SharePage>;

/** A guide's share card, from its heading in src/content/guides/registry.ts. */
export function guideSharePage(slug: string): SharePage {
  return card(guide(slug).heading);
}

/**
 * Pages with an opengraph-image.tsx file in their own folder. The home page
 * counts: the site's own image sits in its folder (src/app). Keep this in
 * step with the files; a unit test checks the two agree.
 */
export const PAGES_WITH_OWN_SHARE_IMAGE: ReadonlySet<string> = new Set([
  "/",
  ...Object.keys(SHARE_PAGES),
  ...guides.map((entry) => guidePath(entry.slug)),
]);
