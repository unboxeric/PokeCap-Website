"use server";

import type { Product } from "@/lib/catalog/types";
import { getProductsByIdsFresh } from "@/lib/catalog/queries";
import { tooManyRequestsMessage } from "@/lib/forms/form-state";
import { rateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { refreshCartSchema } from "./schema";

export type RefreshCartResult = { ok: true; products: Product[] } | { ok: false; message: string };

/**
 * Re-reads the products in a shopper's cart so the cart page can show today's
 * prices and stock. It only returns what the public shop pages already show.
 *
 * This is a convenience for the shopper, not a security check: the checkout
 * reads prices and stock from the database again when an order is created.
 */
export async function refreshCart(productIds: unknown): Promise<RefreshCartResult> {
  try {
    const parsed = refreshCartSchema.safeParse(productIds);
    if (!parsed.success) return { ok: false, message: "We could not read your cart. Please reload the page." };

    const limit = await rateLimit("cart", await getClientIp());
    if (!limit.success) return { ok: false, message: tooManyRequestsMessage(limit.retryAfter) };

    return { ok: true, products: await getProductsByIdsFresh(parsed.data) };
  } catch {
    // Never throw to the browser: the cart keeps working with the prices it already has.
    return {
      ok: false,
      message: "We could not check the latest prices and stock just now. Checkout will check them again.",
    };
  }
}
