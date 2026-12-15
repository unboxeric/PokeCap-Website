"use client";

import { useId, useState } from "react";
import { LockKeyIcon } from "@phosphor-icons/react";
import { capClass } from "@/components/ui/button";
import { track } from "@/lib/analytics/track";
import { syncCart } from "@/lib/cart/sync";
import type { CartChange } from "@/lib/cart/reconcile";
import { useCart } from "@/lib/cart/use-cart";
import { startCheckout } from "@/lib/checkout/actions";
import { features } from "@/lib/env";
import { cn } from "@/lib/utils";
import { CheckoutClosedNotice } from "./checkout-notice";

interface CheckoutButtonProps {
  /**
   * Whether payments can be taken. Defaults to the public store mode; the
   * cart page passes the fuller server-side answer (Stripe and database
   * connected too).
   */
  open?: boolean;
  /** Called when a failed checkout led to the cart being corrected. */
  onCartChanges?: (changes: CartChange[]) => void;
  className?: string;
}

/**
 * Sends the cart to the server and moves the shopper to Stripe's payment
 * page. When the shop is not taking payments the button stays visible but
 * inert, with the reason next to it.
 */
export function CheckoutButton({
  open: openProp = features.checkoutOpen,
  onCartChanges,
  className,
}: CheckoutButtonProps) {
  const { lines, count, subtotalCents, currency, isEmpty } = useCart();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The server has the last word: it also knows whether Stripe and the database are connected.
  const [closedByServer, setClosedByServer] = useState(false);
  const noticeId = useId();
  const errorId = useId();
  const open = openProp && !closedByServer;
  const blocked = !open || isEmpty;

  async function checkout() {
    if (blocked || pending) return;
    setPending(true);
    setError(null);
    track("checkout_started", { items: count, lines: lines.length, value_cents: subtotalCents, currency });

    let leaving = false;
    try {
      const result = await startCheckout(lines.map((line) => ({ productId: line.productId, quantity: line.quantity })));
      if (result.ok) {
        leaving = true;
        window.location.assign(result.url);
        return;
      }
      if (result.reason === "closed") {
        // The notice above the button says the same thing, so no separate error.
        setClosedByServer(true);
        return;
      }
      setError(result.message);
      if (result.refreshCart) {
        const synced = await syncCart();
        if (synced.ok && synced.changes.length > 0) onCartChanges?.(synced.changes);
      }
    } catch {
      setError(
        "We could not reach the shop just now, and you have not been charged. Check your connection and try again.",
      );
    } finally {
      // Stay "busy" while the browser is on its way to the payment page.
      if (!leaving) setPending(false);
    }
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {open ? null : <CheckoutClosedNotice id={noticeId} />}
      <button
        type="button"
        onClick={checkout}
        aria-disabled={blocked || pending}
        aria-describedby={[open ? null : noticeId, error ? errorId : null].filter(Boolean).join(" ") || undefined}
        className={capClass({ tone: "teal", size: "lg" }, "w-full")}
      >
        <LockKeyIcon size={22} weight="fill" aria-hidden="true" />
        {pending ? "Opening secure checkout…" : "Check out"}
      </button>
      <p id={errorId} role="alert" className="field-error mt-0" hidden={!error}>
        {error}
      </p>
      {/* Spoken only: the notice above appears silently, so screen reader users are told why nothing happened. */}
      <p role="alert" className="visually-hidden">
        {closedByServer ? "Checkout is not open yet. No payment can be taken." : null}
      </p>
      {open ? (
        <p className="text-[0.9rem] leading-snug text-ink-soft">
          You pay on Stripe&apos;s secure page. Card details never touch this site.
        </p>
      ) : null}
    </div>
  );
}
