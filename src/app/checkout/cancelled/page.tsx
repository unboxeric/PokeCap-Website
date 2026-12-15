import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { holdMinutes } from "@/lib/checkout/hold";

export const metadata: Metadata = {
  title: "Checkout cancelled",
  robots: { index: false, follow: false },
};

/**
 * Where Stripe sends a shopper who backs out of the payment page.
 *
 * Deliberately a plain static page: merely opening an address must never
 * change an order. The stock hold ends by itself (Stripe expires the session
 * and tells the webhook), or as soon as the shopper starts a new checkout.
 */
export default function CheckoutCancelledPage() {
  return (
    <div className="shell py-12 sm:py-16">
      <div className="sticker mx-auto max-w-2xl p-7 sm:p-10">
        <h1 className="display-md">No payment was taken</h1>
        <p className="lede mt-4">You left the payment page before paying, so nothing was charged.</p>
        <ul className="mt-5 flex list-disc flex-col gap-2 pl-5">
          <li>Your cart is saved on this device, exactly as you left it.</li>
          <li>
            The cards were set aside for you while you were paying. That hold ends by itself within about{" "}
            {holdMinutes()} minutes, or straight away if you check out again.
          </li>
        </ul>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href="/cart" tone="lagoon">
            Back to your cart
          </ButtonLink>
          <ButtonLink href="/shop" tone="paper">
            Keep shopping
          </ButtonLink>
        </div>
        <p className="text-ink-soft mt-6 text-[0.95rem]">
          Something went wrong on the payment page? Tell us at{" "}
          <a className="link" href={`mailto:${siteConfig.contact.email}`}>
            {siteConfig.contact.email}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
