import { CONDITION_ORDER, conditionSummaries } from "@/lib/cards/conditions";
import { conditionLabels, type CardCondition } from "@/lib/cards/types";

/**
 * The words on /condition-guide.
 *
 * The guide is written for someone about to sell cards to PokeCap: how to
 * look a card over, which of the five grades fits, and how to put that into
 * a description. The one-line summaries come from src/lib/cards/conditions.ts
 * (the same lines the forms can show). The detail below follows the wording
 * most card buyers use for each grade.
 *
 * TODO(owner): read every grade through and adjust it so it matches exactly
 * how PokeCap grades cards. Things worth adding once you have decided them:
 *   - how you treat factory quirks (off-centre printing, print lines);
 *   - what you do when a card sits between two grades;
 *   - whether you check cards under a particular light or with magnification.
 */

/** The four places wear shows up, in the order the guide walks through them. */
export const CHECK_AREAS = ["corners", "edges", "surface", "creases"] as const;
export type CheckArea = (typeof CHECK_AREAS)[number];

export interface CheckStep {
  area: CheckArea;
  /** Short name, used as a heading and as the row label under each grade. */
  label: string;
  /** How to look. */
  how: string;
  /** What counts as wear there. */
  lookFor: string;
}

/** How to look a card over, one area at a time. General card-care knowledge, not a PokeCap rule. */
export const checkSteps: readonly CheckStep[] = [
  {
    area: "corners",
    label: "Corners",
    how: "Look at all four corners, on the front and on the back.",
    lookFor: "White specks, a tip that has gone soft or rounded, or the layers of the card starting to split.",
  },
  {
    area: "edges",
    label: "Edges",
    how: "Turn the card over and run your eye along each edge. Wear shows up most easily on the back.",
    lookFor: "White nicks along the border (collectors call it whitening), rough patches and small dents.",
  },
  {
    area: "surface",
    label: "Surface",
    how: "Tilt the card slowly under a bright light, front and back. Marks catch the light as it moves.",
    lookFor: "Scratches, scuffs, dents, cloudy patches, dirt, stains and fingerprints that will not wipe off.",
  },
  {
    area: "creases",
    label: "Creases and bends",
    how: "Hold the card level with your eye, then tilt it under the light again.",
    lookFor:
      "A crease is a line where the card has folded, even if it has been pressed flat since. A bend is a curve with no line. Note warping and water ripples too.",
  },
];

/** Things that make checking easier. Plain advice, no promises. */
export const checkTips: readonly string[] = [
  "Use a bright lamp or daylight near a window. Dim light hides scratches.",
  "Take the card out of its binder pocket, hold it by the edges and keep it in a soft sleeve afterwards.",
  "Check the back as carefully as the front. That is where edge and corner wear usually shows first.",
];

export interface ConditionDetail {
  code: CardCondition;
  label: string;
  /** One sentence, shared with the forms. */
  summary: string;
  /** What that grade looks like, area by area. */
  expect: Record<CheckArea, string>;
  /** A rule of thumb for telling the grade at a glance. */
  quickTest: string;
  /** How worn the illustration looks: 0 is clean, 4 is damaged. */
  wear: 0 | 1 | 2 | 3 | 4;
}

const detail: Record<CardCondition, Omit<ConditionDetail, "code" | "label" | "summary">> = {
  NM: {
    expect: {
      corners: "Sharp and square. At most a speck of white on one or two, usually on the back.",
      edges: "Clean. At most a tiny nick you have to look for.",
      surface: "Clean and glossy. At most a faint mark you only find by tilting the card under a light.",
      creases: "None. The card is flat, with no bends or dents.",
    },
    quickTest: "You have to hunt for a flaw.",
    wear: 0,
  },
  LP: {
    expect: {
      corners: "Light whitening on a few corners. Still square, not rounded.",
      edges: "Light whitening along part of an edge or two.",
      surface: "A few light scratches or small scuffs that show on a close look.",
      creases: "None. The card is flat, with no bends.",
    },
    quickTest: "You can find wear without hunting, but only up close.",
    wear: 1,
  },
  MP: {
    expect: {
      corners: "Whitening on most corners. Some may be slightly rounded.",
      edges: "Whitening along most edges, easy to see on the back.",
      surface: "Scratches, scuffing or light dirt that are easy to see.",
      creases: "May have one light crease or a slight bend.",
    },
    quickTest: "The wear is plain to see as soon as you pick the card up.",
    wear: 2,
  },
  HP: {
    expect: {
      corners: "Rounded, or starting to fray.",
      edges: "Heavy whitening all the way round.",
      surface: "Heavy scratching and scuffing, possibly with dirt or small areas of peeling.",
      creases: "Creases and bends are likely, but the card is still whole.",
    },
    quickTest: "Worn all over, but nothing is torn or missing.",
    wear: 3,
  },
  DMG: {
    expect: {
      corners: "May be bent over, torn or missing.",
      edges: "May be torn, peeling or badly frayed.",
      surface: "May have deep scratches, stains, water damage, ink or writing.",
      creases: "May have deep creases, strong bends or tears.",
    },
    quickTest: "Something has happened to the card beyond ordinary wear.",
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

/** How to put a card's condition into words on the sell form. */
export const describeTips: readonly { title: string; body: string }[] = [
  {
    title: "You do not need to grade every card",
    body: "For a binder or a box, a rough picture is enough, such as “mostly Lightly Played, about twenty Near Mint, a few Damaged”. Save the card-by-card detail for the ones you think are worth the most.",
  },
  {
    title: "Between two grades? Say what you see",
    body: "Pick the lower grade, or skip the grade and describe the card: “Near Mint apart from one white corner” tells us more than a code does.",
  },
  {
    title: "Mention anything out of the ordinary",
    body: "A crease, a dent, ink, water damage or a strongly off-centre print is worth a line, even on a card that is otherwise clean.",
  },
  {
    title: "An honest best guess is all we need",
    body: "An offer is based on what you tell us. If the cards turn out to be in a different condition, the offer may change, so it pays to be accurate rather than hopeful.",
  },
];

/** How graded slabs differ from loose cards. General facts about graded cards, written for a seller. */
export const slabFacts: readonly { title: string; body: string }[] = [
  {
    title: "The grade is a number, and it comes from the grading company",
    body: "A grading company examines the card and gives it a grade, usually out of 10. That number takes the place of the five grades above, so a slab does not need a Near Mint to Damaged grade as well.",
  },
  {
    title: "Tell us what the label says",
    body: "The label shows the grading company, the grade and a certification number. Put all three in your description. The certification number lets a slab be looked up on the grading company's own website.",
  },
  {
    title: "Leave the card in its case",
    body: "A slab is sealed by the grading company and is not meant to be opened. Once a case is opened the grade no longer goes with the card, so do not crack one before selling it.",
  },
  {
    title: "Grades from different companies are not the same",
    body: "Each company has its own standards, so a 9 from one is not automatically equal to a 9 from another. Always name the company next to the grade.",
  },
  {
    title: "Mention the case too",
    body: "Cases pick up scratches and cracks of their own from handling and storage. That does not change the grade, but it is worth a line in your description, and a photo helps.",
  },
];
