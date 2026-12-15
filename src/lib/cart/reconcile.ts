import type { Product } from "@/lib/catalog/types";
import { formatMoney } from "@/lib/utils";
import { quantityLimit } from "./limits";
import { lineFromProduct, type CartLine } from "./line";

/**
 * Compares the cart a shopper has saved in their browser with fresh product
 * data from the server, and works out what to tell them.
 */

export type CartChange =
  /** The listing is gone from the shop (archived or deleted). */
  | { kind: "unavailable"; productId: string; name: string }
  /** The listing still exists but every copy has been bought or is held in another checkout. */
  | { kind: "sold-out"; productId: string; name: string }
  /** Fewer copies are left than the shopper had in their cart. */
  | { kind: "quantity"; productId: string; name: string; from: number; to: number }
  | { kind: "price"; productId: string; name: string; fromCents: number; toCents: number; currency: string };

export interface ReconcileResult {
  lines: CartLine[];
  changes: CartChange[];
}

/**
 * @param checkedIds the product IDs the server was asked about. Lines outside
 *   this list (added while the request was in flight) are left untouched.
 *   Omit it when `products` covers the whole cart.
 */
export function reconcileCart(
  lines: readonly CartLine[],
  products: readonly Product[],
  checkedIds?: readonly string[],
): ReconcileResult {
  const byId = new Map(products.map((product) => [product.id, product]));
  const checked = checkedIds ? new Set(checkedIds) : null;
  const next: CartLine[] = [];
  const changes: CartChange[] = [];

  for (const line of lines) {
    if (checked && !checked.has(line.productId)) {
      next.push(line);
      continue;
    }
    const product = byId.get(line.productId);
    if (!product) {
      changes.push({ kind: "unavailable", productId: line.productId, name: line.name });
      continue;
    }

    const limit = quantityLimit(product.available);
    if (limit <= 0) {
      changes.push({ kind: "sold-out", productId: product.id, name: product.name });
      continue;
    }

    const quantity = Math.min(line.quantity, limit);
    if (quantity < line.quantity) {
      changes.push({ kind: "quantity", productId: product.id, name: product.name, from: line.quantity, to: quantity });
    }
    if (product.priceCents !== line.priceCents) {
      changes.push({
        kind: "price",
        productId: product.id,
        name: product.name,
        fromCents: line.priceCents,
        toCents: product.priceCents,
        currency: product.currency,
      });
    }
    next.push(lineFromProduct(product, quantity));
  }

  return { lines: next, changes };
}

/** One plain sentence per change, for the notice on the cart page. */
export function describeCartChange(change: CartChange): string {
  switch (change.kind) {
    case "unavailable":
      return `${change.name} is no longer listed, so we took it out of your cart.`;
    case "sold-out":
      return `${change.name} has sold out, so we took it out of your cart.`;
    case "quantity":
      return change.to === 1
        ? `Only 1 ${change.name} is left, so we changed your quantity from ${change.from} to 1.`
        : `Only ${change.to} of ${change.name} are left, so we changed your quantity from ${change.from} to ${change.to}.`;
    case "price":
      return change.toCents < change.fromCents
        ? `${change.name} dropped from ${formatMoney(change.fromCents, change.currency)} to ${formatMoney(change.toCents, change.currency)}.`
        : `${change.name} went up from ${formatMoney(change.fromCents, change.currency)} to ${formatMoney(change.toCents, change.currency)}.`;
  }
}
