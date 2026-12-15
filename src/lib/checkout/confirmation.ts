import "server-only";
import { serverFeatures } from "@/lib/env.server";
import { rateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { getStripe } from "@/lib/stripe/client";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { isCheckoutSessionId } from "./schema";

/**
 * What the "thank you" page may show for a Stripe Checkout Session ID taken
 * from the address bar.
 *
 * Anyone can type anything into that address, so this returns the bare
 * minimum (order number, status and total) and never an email, name or
 * address. Every failure collapses into "unknown", which the page shows as
 * one generic message.
 *
 * It only READS. An order is marked paid by the Stripe webhook, never here.
 */
export type Confirmation =
  /** Payments are not connected (demo or preview mode). */
  | { state: "demo" }
  /** Malformed, unknown, unfinished or expired session, or a lookup that failed. */
  | { state: "unknown" }
  /** Paid. `confirmed` is false for the few seconds before the webhook has updated the order. */
  | { state: "paid"; confirmed: boolean; orderNumber: string; totalCents: number; currency: string }
  /** Checkout finished with a payment method that takes days to clear (for example a bank debit). */
  | { state: "processing"; orderNumber: string; totalCents: number; currency: string };

const UNKNOWN: Confirmation = { state: "unknown" };
const SETTLED = new Set(["paid", "shipped", "delivered"]);

export async function getCheckoutConfirmation(sessionId: unknown): Promise<Confirmation> {
  const stripe = getStripe();
  const admin = getAdminSupabase();
  if (!serverFeatures.checkoutOpen || !stripe || !admin) return { state: "demo" };

  if (!isCheckoutSessionId(sessionId)) return UNKNOWN;

  try {
    // Each lookup costs a Stripe API call, so guessing IDs in a loop is slowed down.
    const limit = await rateLimit("cart", await getClientIp());
    if (!limit.success) return UNKNOWN;

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.status !== "complete") return UNKNOWN;

    const { data: order, error } = await admin
      .from("orders")
      .select("order_number, status, total_cents, currency")
      .eq("stripe_checkout_session_id", session.id)
      .maybeSingle();
    if (error || !order) return UNKNOWN;

    const orderNumber = String(order.order_number);
    const currency = String(order.currency);

    if (SETTLED.has(order.status)) {
      return { state: "paid", confirmed: true, orderNumber, totalCents: Number(order.total_cents), currency };
    }
    if (order.status === "refunded") return UNKNOWN;

    // The order row still shows the pre-shipping total until the webhook runs, so use Stripe's figure.
    const totalCents = session.amount_total ?? Number(order.total_cents);
    return session.payment_status === "paid"
      ? { state: "paid", confirmed: false, orderNumber, totalCents, currency }
      : { state: "processing", orderNumber, totalCents, currency };
  } catch {
    // Stripe says "no such session" by throwing. Unknown IDs and outages look the same to the visitor.
    return UNKNOWN;
  }
}
