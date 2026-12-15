"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircleIcon, XIcon } from "@phosphor-icons/react";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { track } from "@/lib/analytics/track";
import { describeCartChange, type CartChange } from "@/lib/cart/reconcile";
import { cartStore } from "@/lib/cart/store";
import { syncCart } from "@/lib/cart/sync";
import { useCart, useHydrated } from "@/lib/cart/use-cart";
import { quoteShipping } from "@/lib/checkout/shipping";
import { formatMoney, plural } from "@/lib/utils";
import { CartEmpty } from "./cart-empty";
import { CartLineRow } from "./cart-line";
import { CheckoutButton } from "./checkout-button";

interface CartViewProps {
  /** True only when the store is live AND payments and the database are connected. */
  checkoutOpen: boolean;
  /** Country names the shop ships to, already formatted for display. */
  shipsTo: string;
}

type Check = { state: "idle" | "checking" | "done" } | { state: "failed"; message: string };

/** The full cart: every line on the left, the order summary and checkout on the right. */
export function CartView({ checkoutOpen, shipsTo }: CartViewProps) {
  const hydrated = useHydrated();
  const { lines, count, subtotalCents, currency, isEmpty } = useCart();
  const [check, setCheck] = useState<Check>({ state: "idle" });
  const [changes, setChanges] = useState<CartChange[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);

  // Once per visit: ask the server for today's prices and stock.
  useEffect(() => {
    // The ref keeps this to a single request even when React runs effects twice in development.
    if (started.current) return;
    started.current = true;
    track("cart_opened", { surface: "page", items: cartStore.getSnapshot().lines.length });
    if (cartStore.getSnapshot().lines.length === 0) return;

    void (async () => {
      setCheck({ state: "checking" });
      const result = await syncCart();
      if (result.ok) {
        setChanges(result.changes);
        setCheck({ state: "done" });
      } else {
        setCheck({ state: "failed", message: result.message });
      }
    })();
  }, []);

  if (!hydrated) {
    return (
      <p role="status" className="py-16 text-center text-ink-soft">
        Loading your cart…
      </p>
    );
  }

  const notices = <ChangeNotice changes={changes} onDismiss={() => setChanges([])} />;

  if (isEmpty) {
    return (
      <>
        {notices}
        <div className="sticker px-4 py-14">
          <CartEmpty>
            <ButtonLink href="/shop" tone="lagoon" size="lg">
              Browse the shop
            </ButtonLink>
          </CartEmpty>
        </div>
      </>
    );
  }

  const shipping = quoteShipping({ subtotalCents, categories: lines.map((line) => line.category) });
  const shippingCents = shipping?.amountCents ?? 0;

  return (
    <>
      {notices}
      <p role="status" className="visually-hidden">
        {announcement}
      </p>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <section aria-labelledby="cart-items-heading" className="sticker p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2
              id="cart-items-heading"
              ref={headingRef}
              tabIndex={-1}
              className="display-sm rounded focus:outline-none"
            >
              {plural(count, "item")} in your cart
            </h2>
            <p className="text-[0.92rem] text-ink-soft" role="status">
              {check.state === "checking"
                ? "Checking prices and stock…"
                : check.state === "done"
                  ? "Prices and stock are up to date."
                  : check.state === "failed"
                    ? check.message
                    : null}
            </p>
          </div>
          <ul className="divide-y-2 divide-dashed divide-pine/20">
            {lines.map((line) => (
              <CartLineRow
                key={line.productId}
                line={line}
                variant="page"
                onRemoved={(removed) => {
                  setAnnouncement(`${removed.name} removed from your cart.`);
                  headingRef.current?.focus();
                }}
              />
            ))}
          </ul>
          <p className="mt-5 border-t-2 border-dashed border-pine/20 pt-3">
            <Link href="/shop" className="link inline-flex min-h-11 items-center">
              Keep shopping
            </Link>
          </p>
        </section>

        <section
          aria-labelledby="order-summary-heading"
          className="sticker sticker-cocoa bg-cream p-5 sm:p-6 lg:sticky lg:top-28"
        >
          <h2 id="order-summary-heading" className="display-sm">
            Order summary
          </h2>
          <dl className="mt-4 flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-4">
              <dt>Subtotal</dt>
              <dd className="tabular font-bold">{formatMoney(subtotalCents, currency)}</dd>
            </div>
            {shipping ? (
              <div className="flex items-baseline justify-between gap-4">
                <dt>
                  Shipping
                  <span className="block text-[0.9rem] leading-snug text-ink-soft">
                    {shipping.label}, {shipping.minDays} to {shipping.maxDays} business days
                  </span>
                </dt>
                <dd className="tabular shrink-0 font-bold">
                  {shipping.kind === "free" ? "Free" : formatMoney(shipping.amountCents, currency)}
                </dd>
              </div>
            ) : null}
            <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-dashed border-cocoa/40 pt-3">
              <dt className="font-display text-[1.15rem] font-semibold">Estimated total</dt>
              <dd className="tabular font-display text-[1.45rem] font-bold">
                {formatMoney(subtotalCents + shippingCents, currency)}
              </dd>
            </div>
          </dl>

          {shipping?.kind === "free" ? (
            <p className="mt-3 flex items-start gap-2 text-[0.95rem] leading-snug font-semibold">
              <CheckCircleIcon size={20} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-leaf" />
              This order ships free.
            </p>
          ) : shipping?.untilFreeCents ? (
            <p className="mt-3 text-[0.95rem] leading-snug">
              Spend {formatMoney(shipping.untilFreeCents, currency)} more and this order ships free.
            </p>
          ) : null}

          <CheckoutButton open={checkoutOpen} onCartChanges={setChanges} className="mt-5" />

          <p className="mt-4 text-[0.9rem] leading-snug text-ink-soft">
            We ship to {shipsTo}. The total is confirmed on the payment page before you pay. Prices are in{" "}
            {siteConfig.commerce.currency}.
          </p>
        </section>
      </div>
    </>
  );
}

/** Tells the shopper what the price and stock check changed in their cart. */
function ChangeNotice({ changes, onDismiss }: { changes: CartChange[]; onDismiss: () => void }) {
  return (
    // The live region is always on the page so that its contents are announced when they appear.
    <div role="status">
      {changes.length > 0 ? (
        <div className="mb-6 flex items-start gap-3 rounded-[1.375rem] border-[2.5px] border-cocoa bg-butter px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="font-display text-[1.05rem] font-semibold">We updated your cart</p>
            <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-5 text-[0.98rem]">
              {changes.map((change) => (
                <li key={`${change.kind}-${change.productId}`}>{describeCartChange(change)}</li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss this notice"
            className="-mt-1.5 -mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-paper"
          >
            <XIcon size={20} weight="bold" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
