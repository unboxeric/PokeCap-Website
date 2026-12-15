/**
 * Where each card sits in the fanned "hand" at the top of the home page.
 * Pure maths, no React: the card-fan component turns these numbers into CSS.
 */

export interface FanSlot {
  /** Sideways shift, as a percentage of the card's own width. */
  x: number;
  /** Downward shift, as a percentage of the card's own height (outer cards sit lower, like a real hand). */
  y: number;
  /** Tilt in degrees. Negative leans left. */
  rotate: number;
  /** Stacking order: the middle card is on top and the others tuck in behind it. */
  layer: number;
  /** Which top corner stays uncovered, so a price tag can sit there. */
  openCorner: "left" | "right";
  /** Seconds to wait before this card is dealt in. */
  delay: number;
}

/** The fan is drawn for at most this many cards. */
export const FAN_MAX_CARDS = 5;

const STEP_X = 46;
const STEP_ROTATE = 10;
const DROP = 6.5;
const FIRST_DEAL = 0.25;
const DEAL_GAP = 0.11;

/** Slots from left to right for `count` cards, centred on the middle of the hand. */
export function fanSlots(count: number): FanSlot[] {
  const cards = Math.max(0, Math.min(FAN_MAX_CARDS, Math.floor(count)));
  const middle = (cards - 1) / 2;
  return Array.from({ length: cards }, (_, index) => {
    const offset = index - middle;
    return {
      x: round(offset * STEP_X),
      y: round(offset * offset * DROP),
      rotate: round(offset * STEP_ROTATE),
      layer: FAN_MAX_CARDS - Math.ceil(Math.abs(offset)),
      openCorner: offset > 0 ? "right" : "left",
      delay: round(FIRST_DEAL + index * DEAL_GAP),
    };
  });
}

/**
 * Puts the first item in the middle of the hand and works outwards, so the
 * most important card (the first featured product) gets the centre spot.
 * [a, b, c, d, e] becomes [d, b, a, c, e].
 */
export function centreOut<T>(items: readonly T[]): T[] {
  const result: T[] = [];
  items.forEach((item, index) => {
    if (index % 2 === 0) result.push(item);
    else result.unshift(item);
  });
  return result;
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}
