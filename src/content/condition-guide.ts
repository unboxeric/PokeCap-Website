import { CONDITION_ORDER, conditionSummaries } from "@/lib/catalog/conditions";
import { conditionLabels, type CardCondition } from "@/lib/catalog/types";

/**
 * The detail behind each condition grade on /condition-guide.
 *
 * The one-line summaries come from src/lib/catalog/conditions.ts (the same
 * lines the product pages show). The detail below follows the wording most
 * card shops use for each grade.
 *
 * TODO(owner): read every grade through and adjust it so it matches exactly
 * how PokeCap grades its cards. Things worth adding once you have decided them:
 *   - how you treat factory quirks (off-centre printing, print lines);
 *   - what you do when a card sits between two grades;
 *   - whether you grade under a particular light or with magnification.
 */

export interface ConditionDetail {
  code: CardCondition;
  label: string;
  /** One sentence, shared with the product pages. */
  summary: string;
  /** What to expect, area by area. */
  expect: {
    edges: string;
    surface: string;
    shape: string;
  };
  /** Who the grade usually suits. General collecting advice, not a promise. */
  suits: string;
  /** How worn the illustration looks: 0 is clean, 4 is damaged. */
  wear: 0 | 1 | 2 | 3 | 4;
}

const detail: Record<CardCondition, Omit<ConditionDetail, "code" | "label" | "summary">> = {
  NM: {
    expect: {
      edges: "Sharp corners and clean edges. At most a speck or two of whitening, usually on the back.",
      surface: "Clean and glossy. At most a faint mark you only find by tilting the card under a light.",
      shape: "Flat, with no creases, bends or dents.",
    },
    suits: "Collectors who want a card that looks fresh in a binder or on display.",
    wear: 0,
  },
  LP: {
    expect: {
      edges: "Light whitening on a few corners or along part of an edge.",
      surface: "A few light scratches or small scuffs that show on a close look.",
      shape: "Flat, with no creases or bends.",
    },
    suits: "Binders and decks. In a sleeve, at arm's length, it still looks clean.",
    wear: 1,
  },
  MP: {
    expect: {
      edges: "Whitening on most corners and edges. Corners may be slightly rounded.",
      surface: "Scratches, scuffing or light dirt that are easy to see.",
      shape: "May have a light crease or a slight bend.",
    },
    suits: "Playing with in sleeves, or filling a gap in a set without paying the Near Mint price.",
    wear: 2,
  },
  HP: {
    expect: {
      edges: "Heavy whitening all the way round. Corners may be rounded or starting to fray.",
      surface: "Heavy scratching and scuffing, possibly with dirt or small areas of peeling.",
      shape: "Creases and bends are likely, but the card is still whole.",
    },
    suits: "A low-cost way to own the card, or a copy to play with in sleeves.",
    wear: 3,
  },
  DMG: {
    expect: {
      edges: "May be torn, peeling or badly frayed.",
      surface: "May have deep scratches, stains, water damage, ink or writing.",
      shape: "May have deep creases, strong bends, tears or missing pieces.",
    },
    suits: "A placeholder until a better copy comes along. Read the listing's description closely before buying.",
    wear: 4,
  },
};

/** The five grades from least wear to most, with everything the guide shows about each. */
export const conditionDetails: readonly ConditionDetail[] = CONDITION_ORDER.map((code) => ({
  code,
  label: conditionLabels[code],
  summary: conditionSummaries[code],
  ...detail[code],
}));

/** Anchor for a grade on the guide page: "nm", "lp", ... */
export function conditionAnchor(code: CardCondition): string {
  return code.toLowerCase();
}

/** How graded slabs differ from loose cards. General facts about graded cards, plus what our listings show. */
export const slabFacts: readonly { title: string; body: string }[] = [
  {
    title: "The grade is a number, and it is not ours",
    body: "A grading company examines the card and gives it a grade out of 10, sometimes with half points. That number is the company's opinion, so we list it exactly as the label shows it and do not add a Near Mint to Damaged grade of our own.",
  },
  {
    title: "The card is sealed in its case",
    body: "The slab is closed by the grading company and is not meant to be opened. You are buying the card and the case together.",
  },
  {
    title: "Every slab has a certification number",
    body: "The label carries a certification number. When we have it, we show it on the listing, so you can look the slab up on the grading company's own website before you buy.",
  },
  {
    title: "Grades from different companies are not the same",
    body: "Each company has its own standards, so a 9 from one is not automatically equal to a 9 from another. The listing always names the company next to the grade.",
  },
  {
    title: "The grade describes the card, not the case",
    body: "Cases can pick up light scratches of their own from handling and storage. If the state of the case matters to you, ask us for photos before you order.",
  },
];
