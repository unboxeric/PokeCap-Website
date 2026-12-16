/**
 * Examples of sealed product and graded cards, for the "What we buy" section
 * on the home page and the graded cards guide.
 *
 * Nothing here is stock. These are examples of the kinds of thing PokeCap
 * buys, never items for sale, and none of them carries a price.
 *
 * Sealed product is DRAWN (src/components/cards/sealed-product-art.tsx): no
 * official box art, set logos or product photos. The names below are our own
 * plain descriptions, not the names of real sets or products.
 *
 * Graded cards are a DRAWN case (src/components/cards/graded-slab.tsx) holding
 * a real card photo from src/data/card-examples.ts. The grade on each label is
 * an example we chose to show what a label looks like; it is not a real grade
 * given to that card by anyone.
 */

/** The shape of drawing to use for a sealed item. */
export type SealedKind = "booster-box" | "japanese-box" | "booster-pack" | "elite-trainer-box" | "tin" | "blister";

/** The colour family of a drawing. Each one maps to the site's colour tokens. */
export type ProductPalette = "teal" | "berry" | "caramel" | "lagoon" | "pine" | "cocoa" | "leaf" | "bluebell";

export interface SealedExample {
  /** A short id, also used as the React key. */
  id: string;
  kind: SealedKind;
  /** What it is, in our own words. Shown under the drawing. */
  title: string;
  /** Roughly when this kind of item comes from. */
  era: "Vintage" | "Mid-era" | "Modern";
  language: "English" | "Japanese";
  /** One short line about it. */
  note: string;
  palette: ProductPalette;
}

export const sealedExamples: readonly SealedExample[] = [
  {
    id: "vintage-booster-box",
    kind: "booster-box",
    title: "Vintage booster box",
    era: "Vintage",
    language: "English",
    note: "An older English box, still in its factory wrap.",
    palette: "cocoa",
  },
  {
    id: "english-booster-box",
    kind: "booster-box",
    title: "English booster box",
    era: "Modern",
    language: "English",
    note: "A newer box of packs, unopened and wrapped.",
    palette: "teal",
  },
  {
    id: "japanese-booster-box",
    kind: "japanese-box",
    title: "Japanese booster box",
    era: "Modern",
    language: "Japanese",
    note: "Smaller boxes with fewer cards per pack.",
    palette: "berry",
  },
  {
    id: "elite-trainer-box",
    kind: "elite-trainer-box",
    title: "Elite trainer box",
    era: "Modern",
    language: "English",
    note: "A lidded box of packs and extras, still sealed.",
    palette: "leaf",
  },
  {
    id: "booster-pack",
    kind: "booster-pack",
    title: "Booster pack",
    era: "Modern",
    language: "English",
    note: "Single packs, with both crimped ends intact.",
    palette: "lagoon",
  },
  {
    id: "vintage-booster-pack",
    kind: "booster-pack",
    title: "Vintage booster pack",
    era: "Vintage",
    language: "English",
    note: "Older loose packs that have never been opened.",
    palette: "caramel",
  },
  {
    id: "collector-tin",
    kind: "tin",
    title: "Collector tin",
    era: "Mid-era",
    language: "English",
    note: "Tins with their packs still inside and sealed.",
    palette: "pine",
  },
  {
    id: "blister-pack",
    kind: "blister",
    title: "Blister pack",
    era: "Modern",
    language: "English",
    note: "Packs in their clear plastic shell on the card.",
    palette: "bluebell",
  },
] as const;

export interface GradedExample {
  /** A short id, also used as the React key. */
  id: string;
  /** The id of a real card photo in src/data/card-examples.ts. */
  cardId: string;
  /** The example grade shown on the label. */
  grade: number;
  /** The word that goes with that grade on a label. */
  gradeLabel: "GEM MINT" | "MINT" | "NM-MT";
}

export const gradedExamples: readonly GradedExample[] = [
  { id: "graded-charizard", cardId: "charizard-ex-151", grade: 10, gradeLabel: "GEM MINT" },
  { id: "graded-chansey", cardId: "chansey-base-set-1st-edition", grade: 9, gradeLabel: "MINT" },
  { id: "graded-lugia", cardId: "lugia-aquapolis", grade: 8, gradeLabel: "NM-MT" },
] as const;
