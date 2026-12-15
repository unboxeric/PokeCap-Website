"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/track";
import { cartStore } from "@/lib/cart/store";

interface OrderPlacedProps {
  orderNumber: string;
  totalCents: number;
  currency: string;
}

/**
 * Runs once the shopper lands back from a finished checkout: empties the cart
 * (those cards are bought) and records the sale for analytics. Draws nothing.
 */
export function OrderPlaced({ orderNumber, totalCents, currency }: OrderPlacedProps) {
  useEffect(() => {
    cartStore.clear();

    // Reloading the page must not count the same order twice.
    const key = `pokecap.order-tracked.${orderNumber}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: better to count once too often than to break the page.
    }
    track("checkout_completed", { value_cents: totalCents, currency });
  }, [orderNumber, totalCents, currency]);

  return null;
}
