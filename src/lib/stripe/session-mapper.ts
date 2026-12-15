import type Stripe from "stripe";
import { isUuid } from "@/lib/checkout/schema";

/**
 * Reads what the order needs out of a Stripe Checkout Session. Pure, so it
 * can be unit tested with a fixture.
 */

export interface PaidSessionDetails {
  paymentIntentId: string | null;
  email: string | null;
  shippingName: string | null;
  shippingAddress: ShippingAddress | null;
  shippingCents: number;
  taxCents: number;
  totalCents: number | null;
}

export interface ShippingAddress {
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
}

/** Our order ID, which we attached when the session was created. Null for sessions that are not ours. */
export function orderIdFromSession(session: Stripe.Checkout.Session): string | null {
  const fromMetadata = session.metadata?.order_id;
  if (isUuid(fromMetadata)) return fromMetadata;
  return isUuid(session.client_reference_id) ? session.client_reference_id : null;
}

const clip = (value: string | null | undefined, max: number) => (value ? value.slice(0, max) : null);

export function paidSessionDetails(session: Stripe.Checkout.Session): PaidSessionDetails {
  const shipping = session.collected_information?.shipping_details ?? null;
  const address = shipping?.address ?? null;
  const intent = session.payment_intent;

  return {
    paymentIntentId: typeof intent === "string" ? intent : (intent?.id ?? null),
    email: clip(session.customer_details?.email ?? session.customer_email, 320),
    shippingName: clip(shipping?.name ?? session.customer_details?.name, 200),
    shippingAddress: address
      ? {
          line1: clip(address.line1, 200),
          line2: clip(address.line2, 200),
          city: clip(address.city, 120),
          state: clip(address.state, 120),
          postal_code: clip(address.postal_code, 32),
          country: clip(address.country, 2),
        }
      : null,
    // Shipping before tax, and all tax together, so subtotal + shipping + tax = total.
    shippingCents: session.total_details?.amount_shipping ?? session.shipping_cost?.amount_subtotal ?? 0,
    taxCents: session.total_details?.amount_tax ?? 0,
    totalCents: session.amount_total,
  };
}
