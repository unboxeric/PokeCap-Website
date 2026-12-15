"use client";

import { ShoppingBagIcon } from "@phosphor-icons/react";
import { useCart, useHydrated } from "@/lib/cart/use-cart";
import { useCartDrawer } from "@/lib/cart/ui";
import { capClass } from "@/components/ui/button";
import { plural } from "@/lib/utils";

/** Header button that opens the cart and shows how many cards are in it. */
export function CartButton() {
  const { count } = useCart();
  const hydrated = useHydrated();
  const { open, isOpen } = useCartDrawer();
  const shown = hydrated ? count : 0;

  return (
    <button
      type="button"
      onClick={open}
      // Lets the drawer return keyboard focus here when it closes.
      data-cart-button
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      // The spoken name includes the number that is shown, so voice control users can say what they see.
      aria-label={`Open cart, ${plural(shown, "item")}`}
      className={capClass({ tone: "caramel", size: "sm" }, "relative gap-1.5 px-3.5")}
    >
      <ShoppingBagIcon size={22} weight="fill" aria-hidden="true" />
      <span className="tabular min-w-[1ch] text-center" aria-hidden="true">
        {shown}
      </span>
    </button>
  );
}
