"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { XIcon } from "@phosphor-icons/react";
import { useScrollLock } from "@/components/providers/smooth-scroll";
import { ButtonLink, capClass } from "@/components/ui/button";
import { track } from "@/lib/analytics/track";
import { cartStore } from "@/lib/cart/store";
import { cartDrawer, useCartDrawer } from "@/lib/cart/ui";
import { useCart, useHydrated } from "@/lib/cart/use-cart";
import { quoteShipping } from "@/lib/checkout/shipping";
import { cn, formatMoney, plural } from "@/lib/utils";
import { CartEmpty } from "./cart-empty";
import { CartLineRow } from "./cart-line";
import { CheckoutButton } from "./checkout-button";
import styles from "./cart-drawer.module.css";

/**
 * Slide-over cart, opened by the header button and by "Add to cart".
 *
 * Radix Dialog handles the hard accessibility parts: focus moves into the
 * drawer and is kept there, Escape closes it, and the page behind is hidden
 * from screen readers while it is open.
 */
export function CartDrawer() {
  const { isOpen, setOpen, close } = useCartDrawer();
  const hydrated = useHydrated();
  const { lines, count, subtotalCents, currency, isEmpty } = useCart();
  const [announcement, setAnnouncement] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);
  useScrollLock(isOpen);

  useEffect(() => {
    if (isOpen) track("cart_opened", { surface: "drawer", items: cartCountNow() });
  }, [isOpen]);

  // The browser's back and forward buttons change the page underneath: do not leave the drawer over it.
  useEffect(() => {
    window.addEventListener("popstate", cartDrawer.close);
    return () => window.removeEventListener("popstate", cartDrawer.close);
  }, []);

  const shipping = quoteShipping({ subtotalCents, categories: lines.map((line) => line.category) });
  const summary = isEmpty ? "Your cart is empty." : `${plural(count, "item")}, subtotal ${formatMoney(subtotalCents, currency)}.`;

  return (
    <Dialog.Root open={hydrated && isOpen} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className={cn("bg-ink/45 fixed inset-0 z-50 backdrop-blur-[2px]", styles.overlay)} />
        <Dialog.Content
          className={cn(
            "bg-mist border-pine fixed inset-y-0 right-0 z-50 flex w-[min(27rem,94vw)] flex-col border-l-[3px] shadow-[-8px_0_0_0_rgb(18_59_59/0.12)] focus:outline-none",
            styles.panel,
          )}
          onCloseAutoFocus={(event) => {
            // The drawer has no Radix trigger, so hand focus back ourselves.
            event.preventDefault();
            cartDrawer.takeOpener()?.focus();
          }}
        >
          <div className="border-pine/25 flex items-center justify-between gap-4 border-b-2 px-5 py-4">
            <Dialog.Title ref={titleRef} tabIndex={-1} className="display-md rounded focus:outline-none">
              Your cart
            </Dialog.Title>
            <Dialog.Close asChild>
              <button type="button" aria-label="Close cart" className={capClass({ tone: "paper", size: "sm", iconOnly: true })}>
                <XIcon size={22} weight="bold" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="visually-hidden">{summary}</Dialog.Description>

          {/* Spoken, not shown: tells screen reader users what just changed. */}
          <p role="status" className="visually-hidden">
            {announcement}
          </p>

          <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-5">
            {isEmpty ? (
              <CartEmpty className="py-14">
                <ButtonLink href="/shop" tone="lagoon" onClick={close}>
                  Browse the shop
                </ButtonLink>
              </CartEmpty>
            ) : (
              <ul className="divide-pine/20 divide-y-2 divide-dashed py-2">
                {lines.map((line) => (
                  <CartLineRow
                    key={line.productId}
                    line={line}
                    variant="drawer"
                    onNavigate={close}
                    onRemoved={(removed) => {
                      setAnnouncement(`${removed.name} removed from your cart.`);
                      // The button that had focus is gone; park focus on the heading.
                      titleRef.current?.focus();
                    }}
                  />
                ))}
              </ul>
            )}
          </div>

          {isEmpty ? null : (
            <div className="border-pine bg-paper flex flex-col gap-3 border-t-[2.5px] px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <div className="flex items-baseline justify-between gap-4">
                <p className="font-display text-[1.1rem] font-semibold">
                  Subtotal <span className="text-ink-soft font-sans text-[0.92rem] font-normal">({plural(count, "item")})</span>
                </p>
                <p className="tabular font-display text-[1.3rem] font-bold">{formatMoney(subtotalCents, currency)}</p>
              </div>
              {shipping ? (
                <p className="text-ink-soft text-[0.92rem] leading-snug">
                  {shipping.kind === "free"
                    ? "This order ships free."
                    : `Shipping from ${formatMoney(shipping.amountCents, currency)}, added at checkout.`}
                  {shipping.untilFreeCents ? ` Spend ${formatMoney(shipping.untilFreeCents, currency)} more and it ships free.` : null}
                </p>
              ) : null}
              <CheckoutButton />
              <Link href="/cart" onClick={close} className="link self-center py-2 text-[0.98rem]">
                View full cart
              </Link>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Item count at the moment of the call, read outside React so the tracking effect has no extra dependencies. */
function cartCountNow(): number {
  return cartStore.getSnapshot().lines.reduce((sum, line) => sum + line.quantity, 0);
}
