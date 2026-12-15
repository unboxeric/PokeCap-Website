"use client";

import { useState } from "react";
import { ShoppingBagIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button, type ButtonSize } from "@/components/ui/button";
import { track } from "@/lib/analytics/track";
import { MAX_QUANTITY_PER_LINE, quantityLimit } from "@/lib/cart/limits";
import { cartStore } from "@/lib/cart/store";
import { cartDrawer } from "@/lib/cart/ui";
import { useCart, useHydrated } from "@/lib/cart/use-cart";
import type { Product } from "@/lib/catalog/types";
import { QuantityStepper } from "./quantity-stepper";

const FAILURES = {
  "sold-out": "Sorry, that one has just sold out.",
  limit: "You already have as many of these as we can sell you.",
  "cart-full": "Your cart is full. Check out, or remove something, before adding more.",
} as const;

/**
 * "Add to cart" for a product page: a quantity picker (when more than one
 * copy can be bought) and the button itself. Adding opens the cart drawer.
 *
 * The limits here are a courtesy. Stock is checked again, for real, when a
 * checkout is created on the server.
 */
export function AddToCart({ product, size = "lg" }: { product: Product; size?: ButtonSize }) {
  const [wanted, setWanted] = useState(1);
  const hydrated = useHydrated();
  const { lines } = useCart();

  const limit = quantityLimit(product.available);
  const inCart = hydrated ? (lines.find((line) => line.productId === product.id)?.quantity ?? 0) : 0;
  const remaining = Math.max(0, limit - inCart);
  const quantity = Math.max(1, Math.min(wanted, remaining));

  if (limit === 0) {
    return (
      <div className="flex flex-col items-start gap-2">
        <Button size={size} disabled>
          Sold out
        </Button>
        <p className="text-[0.95rem] text-ink-soft">This listing is not available right now.</p>
      </div>
    );
  }

  if (remaining === 0) {
    const capped = limit === MAX_QUANTITY_PER_LINE && product.available > limit;
    return (
      <div className="flex flex-col items-start gap-2">
        <Button size={size} tone="paper" onClick={cartDrawer.open} aria-haspopup="dialog">
          <ShoppingBagIcon size={22} weight="fill" aria-hidden="true" />
          View cart
        </Button>
        <p className="text-[0.95rem] text-ink-soft">
          {capped
            ? `You have ${inCart} in your cart, which is the most one order can hold.`
            : inCart === 1
              ? "This one is already in your cart."
              : `All ${inCart} we have are already in your cart.`}
        </p>
      </div>
    );
  }

  function add() {
    const result = cartStore.add(product, quantity);
    if (!result.ok) {
      toast.error(FAILURES[result.reason]);
      return;
    }
    track("product_added_to_cart", {
      product_id: product.id,
      category: product.category,
      price_cents: product.priceCents,
      currency: product.currency,
      quantity,
    });
    toast.success(`${product.name} added to your cart`, {
      description: quantity > 1 ? `Quantity: ${quantity}` : undefined,
      duration: 2500,
    });
    setWanted(1);
    cartDrawer.open();
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-3">
        {remaining > 1 ? (
          <QuantityStepper itemName={product.name} value={quantity} max={remaining} onChange={setWanted} />
        ) : null}
        <Button size={size} tone="lagoon" onClick={add} aria-haspopup="dialog">
          <ShoppingBagIcon size={22} weight="fill" aria-hidden="true" />
          Add to cart
        </Button>
      </div>
      {inCart > 0 ? <p className="text-[0.95rem] text-ink-soft">{inCart} already in your cart.</p> : null}
    </div>
  );
}
