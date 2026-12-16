/**
 * Real photos of sealed product and graded cards, shown on the home page
 * ("Examples of what we buy"), on the graded cards guide, and on /credits.
 *
 * Nothing here is stock. These are examples of the kinds of thing PokeCap
 * buys, never items for sale, and none of them carries a price.
 *
 * Two kinds of photo, told apart by `credit.kind`:
 *  - "commons": from Wikimedia Commons under a free licence (public domain,
 *    CC0, CC BY or CC BY-SA). The credit must stay with the photo: the
 *    photographer, the licence, and a link to the file's page. Put a WebP (at
 *    most 1280 pixels wide) in public/products/ and add an entry with its credit.
 *  - "owner": photos the owner supplied, like the card photos in public/cards.
 *    There is no photographer, licence or link to record, so none is invented:
 *    they show no credit line, and /credits says in one line that PokeCap
 *    supplied them. The graded examples live in public/cards/graded/.
 *
 * Several sealed examples are cropped from the same photo of a shelf of
 * boxes and packs; `cropped: true` marks them, because a CC BY-SA licence
 * asks us to say when a photo was changed.
 */

/** A photo from Wikimedia Commons, credited as its licence asks. */
export interface CommonsCredit {
  kind: "commons";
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

/** A photo the owner supplied ("supplied by PokeCap"). Nothing else is recorded, on purpose. */
export interface OwnerCredit {
  kind: "owner";
}

export type ProductCredit = CommonsCredit | OwnerCredit;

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
  credit: ProductCredit;
}

/** True for a Commons photo, which must be shown with its credit. */
export function isCommonsCredit(credit: ProductCredit): credit is CommonsCredit {
  return credit.kind === "commons";
}

/** "Pokemon cards and sets.jpg" by Fernando Martello: a shop shelf of sealed boxes and packs. */
const shelfCredit = {
  kind: "commons",
  author: "Fernando Martello",
  licence: "CC BY-SA 4.0",
  licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Pokemon_cards_and_sets.jpg",
  fileTitle: "Pokemon cards and sets.jpg",
} as const satisfies CommonsCredit;

const suppliedByPokeCap = { kind: "owner" } as const satisfies OwnerCredit;

export const productExamples: readonly ProductExample[] = [
  {
    id: "booster-packs",
    kind: "sealed",
    title: "Booster packs",
    src: "/products/booster-packs.webp",
    width: 440,
    height: 270,
    alt: "Three sealed Pokémon booster packs standing side by side, printed in Spanish.",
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
    credit: { ...shelfCredit, cropped: true },
  },
  // Graded cards in PSA cases, from photos the owner supplied. The alt text
  // reads the label as printed: year, card, number, and the grade.
  {
    id: "shining-charizard-neo-destiny-psa-8",
    kind: "graded",
    title: "Shining Charizard, Neo Destiny, PSA 8",
    src: "/cards/graded/shining-charizard-neo-destiny-psa-8.webp",
    width: 800,
    height: 1375,
    alt: "A 2002 English Shining Charizard card from Neo Destiny, number 107, in a PSA case whose label reads NM-MT 8.",
    credit: suppliedByPokeCap,
  },
  {
    id: "squirtle-mcdonalds-japanese-psa-10",
    kind: "graded",
    title: "Squirtle, Japanese McDonald's promo, PSA 10",
    src: "/cards/graded/squirtle-mcdonalds-japanese-psa-10.webp",
    width: 800,
    height: 1326,
    alt: "A 2002 Japanese McDonald's Squirtle holo card, number 007, in a PSA case whose label reads GEM MT 10.",
    credit: suppliedByPokeCap,
  },
  {
    id: "ditto-phantom-gate-promo-japanese-psa-9",
    kind: "graded",
    title: "Ditto, Japanese Phantom Gate promo, PSA 9",
    src: "/cards/graded/ditto-phantom-gate-promo-japanese-psa-9.webp",
    width: 800,
    height: 1350,
    alt: "A 2014 Japanese Ditto holo card, an XY promo for Phantom Gate, number 77, in a PSA case whose label reads MINT 9.",
    credit: suppliedByPokeCap,
  },
  {
    id: "raichu-bulbasaur-deck-japanese-psa-10",
    kind: "graded",
    title: "Raichu, Japanese Bulbasaur deck, PSA 10",
    src: "/cards/graded/raichu-bulbasaur-deck-japanese-psa-10.webp",
    width: 800,
    height: 1360,
    alt: "A 1999 Japanese Raichu card from the Bulbasaur deck, number 3, in a PSA case whose label reads GEM MT 10.",
    credit: suppliedByPokeCap,
  },
  {
    id: "bulbasaur-bulbasaur-deck-japanese-psa-10",
    kind: "graded",
    title: "Bulbasaur, Japanese Bulbasaur deck, PSA 10",
    src: "/cards/graded/bulbasaur-bulbasaur-deck-japanese-psa-10.webp",
    width: 800,
    height: 1299,
    alt: "A 1999 Japanese Bulbasaur card from the Bulbasaur deck, number 18, in a PSA case whose label reads GEM MT 10.",
    credit: suppliedByPokeCap,
  },
] as const;

export const sealedPhotos = productExamples.filter((example) => example.kind === "sealed");
export const gradedPhotos = productExamples.filter((example) => example.kind === "graded");

/* ------------------------------------------------------------------------- */
/* Drawn graded cases, each holding one of the owner's real card photos.     */
/* ------------------------------------------------------------------------- */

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
