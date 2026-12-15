import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { shipsToText } from "@/lib/checkout/ships-to";
import { serverFeatures } from "@/lib/env.server";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review the cards in your cart before you check out.",
  // A cart is personal and has nothing for a search engine.
  robots: { index: false, follow: false },
};

/**
 * The cart lives in the shopper's browser, so this page is a static frame and
 * the cart itself is drawn by a Client Component once it has loaded.
 */
export default function CartPage() {
  // Payments need all three: the store switched to "live", Stripe keys, and the database secret key.
  const checkoutOpen = serverFeatures.checkoutOpen && serverFeatures.stripe && serverFeatures.supabaseAdmin;

  return (
    <div className="shell py-10 sm:py-14">
      <h1 className="display-lg mb-8">Your cart</h1>
      <noscript>
        <p className="sticker mb-6 p-5">
          Your cart is kept in this browser, and showing it needs JavaScript. Please turn JavaScript on and reload the
          page.
        </p>
      </noscript>
      <CartView checkoutOpen={checkoutOpen} shipsTo={shipsToText()} />
    </div>
  );
}
