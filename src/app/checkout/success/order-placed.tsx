"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/track";
import { cartStore } from "@/lib/cart/store";

interface OrderPlacedProps {
  orderNumber: string;
  totalCents: number;
  currency: string;
}

/** Remembers the last order this browser finished, so a reload does not repeat the work below. */
const LAST_ORDER_KEY = "pokecap.last-order";

/**
 * Runs once when the shopper lands back from a finished checkout: empties the
 * cart (those cards are bought) and records the sale for analytics. Draws
 * nothing.
 *
 * "Once" matters: someone who comes back to this page later, with new cards
 * in their cart, must not have that cart emptied.
 */
export function OrderPlaced({ orderNumber, totalCents, currency }: OrderPlacedProps) {
  useEffect(() => {
    try {
      if (window.localStorage.getItem(LAST_ORDER_KEY) === orderNumber) return;
      window.localStorage.setItem(LAST_ORDER_KEY, orderNumber);
    } catch {
      // Storage blocked: carry on. Clearing or counting once too often beats leaving bought cards in the cart.
    }
    cartStore.clear();
    track("checkout_completed", { value_cents: totalCents, currency });
  }, [orderNumber, totalCents, currency]);

  return null;
}
