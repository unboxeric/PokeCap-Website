/**
 * Real photos of sealed product and graded cards, shown on the home page
 * ("What we buy"), on the graded cards guide, and credited on /credits.
 *
 * Nothing here is stock. These are examples of the kinds of thing PokeCap
 * buys, never items for sale, and none of them carries a price.
 *
 * Every photo comes from Wikimedia Commons under a free licence (public
 * domain, CC0, CC BY or CC BY-SA). The credit must stay with the photo:
 * the photographer, the licence, and a link to the file's page. To add one,
 * put a WebP (at most 1280 pixels wide) in public/products/ and add an entry
 * below with its credit.
 *
 * Several sealed examples are cropped from the same photo of a shelf of
 * boxes and packs; `cropped: true` marks them, because a CC BY-SA licence
 * asks us to say when a photo was changed.
 */

export interface ProductCredit {
  /** The photographer, as named on the file's page. */
  author: string;
  /** The licence's short name, for example "CC BY-SA 4.0" or "Public domain". */
  licence: string;
  /** The licence's own page, where there is one. */
  licenceUrl?: string;
  /** The file's page on Wikimedia Commons. Always https. */
  sourceUrl: string;
  /** The file's title on Commons. */
  fileTitle: string;
  /** True when we cut this example out of a larger photo. */
  cropped?: boolean;
}

export interface ProductExample {
  /** A short id, also used as the React key and the file name. */
  id: string;
  kind: "sealed" | "graded";
  /** What it is, in plain words. Shown under the photo. */
  title: string;
  /** Path under public/. */
  src: string;
  width: number;
  height: number;
  /** One plain sentence saying what is in the photo. */
  alt: string;
  /** A short extra line shown with the photo where there is room. */
  note?: string;
  credit: ProductCredit;
}

/** "Pokemon cards and sets.jpg" by Fernando Martello: a shop shelf of sealed boxes and packs. */
const shelfCredit = {
  author: "Fernando Martello",
  licence: "CC BY-SA 4.0",
  licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Pokemon_cards_and_sets.jpg",
  fileTitle: "Pokemon cards and sets.jpg",
} as const satisfies ProductCredit;

export const productExamples: readonly ProductExample[] = [
  {
    id: "booster-packs",
    kind: "sealed",
    title: "Booster packs",
    src: "/products/booster-packs.webp",
    width: 440,
    height: 270,
    alt: "Three sealed Pokémon booster packs standing side by side, printed in Spanish.",
    note: "Single packs, English or another language, never opened.",
    credit: { ...shelfCredit, cropped: true },
  },
  {
    id: "booster-bundles",
    kind: "sealed",
    title: "Booster bundles",
    src: "/products/booster-bundles.webp",
    width: 380,
    height: 390,
    alt: "Two sealed Pokémon booster bundle boxes, one in English and one in Spanish, each holding six packs.",
    note: "Boxes of packs, still in their factory wrap.",
    credit: { ...shelfCredit, cropped: true },
  },
  {
    id: "build-and-battle-boxes",
    kind: "sealed",
    title: "Build and battle boxes",
    src: "/products/build-and-battle-boxes.webp",
    width: 406,
    height: 305,
    alt: "Two sealed Pokémon Build & Battle boxes side by side.",
    note: "Boxed sets with packs inside, unopened.",
    credit: { ...shelfCredit, cropped: true },
  },
  {
    id: "booster-display-box",
    kind: "sealed",
    title: "Display box of packs",
    src: "/products/booster-display-box.webp",
    width: 380,
    height: 445,
    alt: "An open shop display box full of sealed Pokémon booster packs.",
    note: "Full boxes of packs, as they come from the maker.",
    credit: { ...shelfCredit, cropped: true },
  },
  {
    id: "graded-psa-baseball-card",
    kind: "graded",
    title: "A graded card in its case",
    src: "/products/graded-psa-baseball-card.webp",
    width: 448,
    height: 744,
    alt: "An old baseball card sealed in a clear plastic grading case, with the grading company's label across the top.",
    note: "This one is a 1909 baseball card. Graded Pokémon cards come back in the same kind of clear, sealed case.",
    credit: {
      // As named on the file's page. The card is from 1909, and Commons lists the file as public domain.
      author: "Uncredited baseball card artist",
      licence: "Public domain",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:1909_T206_Honus_Wagner_Baseball_Card_with_PSA_grade_EX_5-MC.jpg",
      fileTitle: "1909 T206 Honus Wagner Baseball Card with PSA grade EX 5-MC.jpg",
    },
  },
] as const;

export const sealedPhotos = productExamples.filter((example) => example.kind === "sealed");
export const gradedPhotos = productExamples.filter((example) => example.kind === "graded");

/* ------------------------------------------------------------------------- */
/* Drawn fallbacks, used only where a kind has no photo above.                */
/* ------------------------------------------------------------------------- */

/** The shape of a drawn sealed item (src/components/cards/sealed-product-art.tsx). */
export type SealedKind = "booster-box" | "japanese-box" | "booster-pack" | "elite-trainer-box" | "tin" | "blister";

/** The colour family of a drawing. Each one maps to the site's colour tokens. */
export type ProductPalette = "teal" | "berry" | "caramel" | "lagoon" | "pine" | "cocoa" | "leaf" | "bluebell";

/**
 * A drawn graded case (src/components/cards/graded-slab.tsx) holding a real
 * card photo from src/data/card-examples.ts. The grade on its label is an
 * example we chose, not a real grade given to that card.
 */
export interface GradedExample {
  id: string;
  /** The id of a real card photo in src/data/card-examples.ts. */
  cardId: string;
  grade: number;
  gradeLabel: "GEM MINT" | "MINT" | "NM-MT";
}

export const gradedExamples: readonly GradedExample[] = [
  { id: "graded-charizard", cardId: "charizard-ex-151", grade: 10, gradeLabel: "GEM MINT" },
  { id: "graded-chansey", cardId: "chansey-base-set-1st-edition", grade: 9, gradeLabel: "MINT" },
  { id: "graded-lugia", cardId: "lugia-aquapolis", grade: 8, gradeLabel: "NM-MT" },
] as const;
