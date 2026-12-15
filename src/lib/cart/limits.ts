import { siteConfig } from "@/config/site";

/**
 * Cart size limits, shared by the browser cart and the server-side checkout
 * validation so the two can never disagree.
 */

/** Most different listings one cart (and one order) can hold. */
export const MAX_LINES = 50;

/** Most units of a single listing. Set in src/config/site.ts. */
export const MAX_QUANTITY_PER_LINE: number = siteConfig.commerce.maxQuantityPerLine;

/** How many units of a listing a shopper may hold, given how many are available. */
export function quantityLimit(available: number): number {
  if (!Number.isFinite(available)) return 0;
  return Math.max(0, Math.min(MAX_QUANTITY_PER_LINE, Math.trunc(available)));
}
