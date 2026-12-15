import type { CardCondition } from "./types";

/**
 * One plain sentence per condition grade, for the product page and anywhere
 * else a short reminder helps. The long version lives on /condition-guide.
 *
 * These follow the wording most card shops use for each grade.
 * TODO(owner): read these through and adjust them so they match exactly how
 * PokeCap grades its cards.
 */
export const conditionSummaries: Record<CardCondition, string> = {
  NM: "Looks close to fresh from the pack. At most a tiny flaw you have to look for, such as a faint mark on one edge.",
  LP: "Light wear you can see on a close look, such as minor whitening on the edges or a few faint surface scratches. No creases or bends.",
  MP: "Clear wear from play: whitening around the edges, scratches or scuffs, and possibly a light crease.",
  HP: "Heavy wear all over: strong whitening, scratches and creases. The card is still whole.",
  DMG: "Damage beyond normal wear, such as tears, deep creases, water damage or writing on the card.",
};

/** The grades from best to worst, for lists and tables. */
export const CONDITION_ORDER: readonly CardCondition[] = ["NM", "LP", "MP", "HP", "DMG"];
