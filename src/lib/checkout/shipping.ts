import { siteConfig } from "@/config/site";
import type { ProductCategory } from "@/lib/catalog/types";

/**
 * Shipping price for a cart. One pure function, used both for the estimate on
 * the cart page and for the amount Stripe actually charges, so the two always
 * agree. The rates themselves live in src/config/site.ts.
 */

export interface ShippingRate {
  /** Name shown to the shopper. */
  label: string;
  /** Price in minor units (cents). */
  amount: number;
  /** Delivery estimate in business days. */
  minDays: number;
  maxDays: number;
}

export interface ShippingConfig {
  /** Letter rate: only for carts made up entirely of singles. */
  standard: ShippingRate;
  /** Parcel rate: anything with sealed product, slabs or supplies in it. */
  parcel: ShippingRate;
  /** Subtotal (minor units) from which shipping is free. null means shipping is never free. */
  freeOver: number | null;
}

export interface ShippingQuote {
  kind: "free" | "standard" | "parcel";
  label: string;
  amountCents: number;
  minDays: number;
  maxDays: number;
  /** How much more the shopper needs to spend for free shipping. 0 when already free; null when never free. */
  untilFreeCents: number | null;
}

export interface ShippingInput {
  /** Sum of the line totals, in minor units. */
  subtotalCents: number;
  /** Category of every line in the cart. */
  categories: readonly ProductCategory[];
}

export const FREE_SHIPPING_LABEL = "Free tracked shipping";

/** Returns null for an empty cart: there is nothing to ship. */
export function quoteShipping(
  { subtotalCents, categories }: ShippingInput,
  config: ShippingConfig = siteConfig.commerce.shipping,
): ShippingQuote | null {
  if (categories.length === 0) return null;

  // A letter only fits loose cards. One box, slab or pack of sleeves makes it a parcel.
  const kind = categories.every((category) => category === "singles") ? "standard" : "parcel";
  const rate = config[kind];
  const freeOver = config.freeOver;

  if (freeOver !== null && subtotalCents >= freeOver) {
    return {
      kind: "free",
      label: FREE_SHIPPING_LABEL,
      amountCents: 0,
      minDays: rate.minDays,
      maxDays: rate.maxDays,
      untilFreeCents: 0,
    };
  }

  return {
    kind,
    label: rate.label,
    amountCents: rate.amount,
    minDays: rate.minDays,
    maxDays: rate.maxDays,
    untilFreeCents: freeOver === null ? null : freeOver - subtotalCents,
  };
}
