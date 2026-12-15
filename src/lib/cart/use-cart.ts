"use client";

import { useSyncExternalStore } from "react";
import { siteConfig } from "@/config/site";
import { cartCount, cartStore, cartSubtotalCents } from "./store";

/** Subscribe a component to the cart. Renders an empty cart on the server and first paint. */
export function useCart() {
  const cart = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot);
  return {
    lines: cart.lines,
    count: cartCount(cart),
    subtotalCents: cartSubtotalCents(cart),
    currency: cart.lines[0]?.currency ?? siteConfig.commerce.currency,
    isEmpty: cart.lines.length === 0,
  };
}

/** True once the component has hydrated, so cart-dependent UI can avoid a flash of "empty". */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
