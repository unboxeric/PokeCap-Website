"use client";

import { refreshCart } from "./actions";
import type { CartChange } from "./reconcile";
import { cartStore } from "./store";

export type SyncResult = { ok: true; changes: CartChange[] } | { ok: false; message: string };

/**
 * Asks the server for today's prices and stock for everything in the cart,
 * updates the saved cart, and reports what changed.
 *
 * If the server cannot be reached the cart is left exactly as it was: a
 * network blip must never empty somebody's cart.
 */
export async function syncCart(): Promise<SyncResult> {
  const ids = cartStore.getSnapshot().lines.map((line) => line.productId);
  if (ids.length === 0) return { ok: true, changes: [] };

  try {
    const result = await refreshCart(ids);
    if (!result.ok) return result;
    return { ok: true, changes: cartStore.refresh(result.products, ids) };
  } catch {
    return {
      ok: false,
      message: "We could not check the latest prices and stock just now. Checkout will check them again.",
    };
  }
}
