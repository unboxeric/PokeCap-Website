import type Stripe from "stripe";
import type { PendingOrder } from "@/lib/checkout/schema";
import type { ShippingQuote } from "@/lib/checkout/shipping";

/**
 * Builds the request for a Stripe Checkout Session from an order that the
 * database has already priced. Pure (no network, no secrets), so it can be
 * unit tested.
 */

export interface CheckoutSessionInput {
  /** Priced order returned by create_pending_order. Every amount comes from the database. */
  order: PendingOrder;
  shipping: ShippingQuote;
  /** ISO country codes the shop ships to. */
  shipsTo: readonly string[];
  /** Site origin without a trailing slash, e.g. "https://pokecap.example". */
  siteUrl: string;
  /** Shopper's email when they are signed in. Guests type it on the Stripe page. */
  customerEmail: string | null;
  /** When the session (and the stock hold) ends, in seconds since 1970. */
  expiresAt: number;
  automaticTax: boolean;
}

type SessionParams = Stripe.Checkout.SessionCreateParams;
type LineItem = NonNullable<SessionParams["line_items"]>[number];

const isPublicImage = (url: string | null): url is string => typeof url === "string" && /^https:\/\//.test(url);

function describeItem(item: PendingOrder["items"][number]): string | undefined {
  const parts = [item.set_name, item.card_number ? `#${item.card_number}` : null].filter(Boolean);
  return parts.length ? parts.join(" ").slice(0, 300) : undefined;
}

export function buildCheckoutSessionParams({
  order,
  shipping,
  shipsTo,
  siteUrl,
  customerEmail,
  expiresAt,
  automaticTax,
}: CheckoutSessionInput): SessionParams {
  const currency = order.currency.toLowerCase();
  const origin = siteUrl.replace(/\/+$/, "");

  const lineItems: LineItem[] = order.items.map((item) => ({
    quantity: item.quantity,
    price_data: {
      currency,
      unit_amount: item.unit_price_cents,
      ...(automaticTax ? { tax_behavior: "exclusive" as const } : {}),
      product_data: {
        name: item.name.slice(0, 250),
        description: describeItem(item),
        images: isPublicImage(item.image_url) ? [item.image_url] : undefined,
        metadata: { product_id: item.product_id },
      },
    },
  }));

  return {
    mode: "payment",
    line_items: lineItems,
    shipping_address_collection: {
      allowed_countries: [...shipsTo] as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
    },
    // Exactly one option, computed on the server: the shopper cannot pick a cheaper rate.
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: shipping.label,
          fixed_amount: { amount: shipping.amountCents, currency },
          delivery_estimate: {
            minimum: { unit: "business_day", value: shipping.minDays },
            maximum: { unit: "business_day", value: shipping.maxDays },
          },
          ...(automaticTax ? { tax_behavior: "exclusive" as const } : {}),
        },
      },
    ],
    ...(automaticTax ? { automatic_tax: { enabled: true } } : {}),
    // Both point at our order, so the webhook can find it again.
    client_reference_id: order.order_id,
    metadata: { order_id: order.order_id, order_number: order.order_number },
    payment_intent_data: { metadata: { order_id: order.order_id, order_number: order.order_number } },
    ...(customerEmail ? { customer_email: customerEmail } : {}),
    expires_at: expiresAt,
    // Stripe swaps {CHECKOUT_SESSION_ID} for the real ID when it sends the shopper back.
    success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout/cancelled`,
  };
}

/** A retry of the same order must reuse the same key so Stripe returns the same session. */
export function checkoutIdempotencyKey(orderId: string): string {
  return `checkout:${orderId}`;
}
