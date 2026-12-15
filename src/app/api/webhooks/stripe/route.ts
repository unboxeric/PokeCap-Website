import { revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { reportCheckoutProblem } from "@/lib/checkout/report";
import { serverEnv } from "@/lib/env.server";
import { getStripe } from "@/lib/stripe/client";
import { orderIdFromSession, paidSessionDetails } from "@/lib/stripe/session-mapper";
import { getAdminSupabase } from "@/lib/supabase/admin";

/**
 * Stripe webhook: the ONLY place an order becomes "paid".
 *
 * Stripe calls this address after a checkout finishes, expires or fails. The
 * request is trusted only once its signature has been checked against
 * STRIPE_WEBHOOK_SECRET, which needs the exact bytes Stripe sent (so the body
 * is read as text and never re-serialised).
 *
 * Stripe can deliver the same event more than once. The stripe_events table
 * remembers which events are done, and the database functions used here do
 * nothing the second time, so repeats are harmless.
 *
 * Status codes matter: 2xx tells Stripe "done", anything else makes it try
 * again later (for up to three days).
 */

const reply = (body: string, status: number) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

export async function POST(request: Request): Promise<Response> {
  const stripe = getStripe();
  const secret = serverEnv.stripeWebhookSecret;
  const admin = getAdminSupabase();
  if (!stripe || !secret || !admin) return reply("Payments are not configured", 503);

  const signature = request.headers.get("stripe-signature");
  if (!signature) return reply("Missing signature", 400);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return reply("Invalid signature", 400);
  }

  try {
    const { data: seen, error: lookupError } = await admin
      .from("stripe_events")
      .select("id")
      .eq("id", event.id)
      .maybeSingle();
    if (lookupError) throw new Error(lookupError.message);
    if (seen) return reply("Already processed", 200);

    const stockChanged = await handle(admin, event);

    // Recorded only after the work succeeded, so a failed event is retried by Stripe.
    const { error: recordError } = await admin
      .from("stripe_events")
      .upsert({ id: event.id, type: event.type }, { onConflict: "id", ignoreDuplicates: true });
    if (recordError) throw new Error(recordError.message);

    if (stockChanged) revalidateTag(CATALOG_TAG, "max");
    return reply("ok", 200);
  } catch (error) {
    reportCheckoutProblem("stripe webhook", error, { event_id: event.id, event_type: event.type });
    return reply("Processing failed", 500);
  }
}

/** Applies one event. Returns true when product stock changed. Throws to make Stripe retry. */
async function handle(admin: SupabaseClient, event: Stripe.Event): Promise<boolean> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      // "completed" only means the shopper finished the form. For bank debits and
      // similar the money arrives later, announced by async_payment_succeeded.
      if (session.payment_status !== "paid") return false;
      return markPaid(admin, session, event.id);
    }
    case "checkout.session.expired":
      return release(admin, event.data.object, "expired");
    case "checkout.session.async_payment_failed":
      return release(admin, event.data.object, "cancelled");
    default:
      // Events we did not ask for are acknowledged and ignored.
      return false;
  }
}

async function markPaid(admin: SupabaseClient, session: Stripe.Checkout.Session, eventId: string): Promise<boolean> {
  const orderId = orderIdFromSession(session);
  // A payment that did not start on this site (for example a payment link made by hand in Stripe).
  if (!orderId) return false;

  const details = paidSessionDetails(session);
  const { data, error } = await admin.rpc("mark_order_paid", {
    p_order_id: orderId,
    p_payment_intent_id: details.paymentIntentId,
    p_email: details.email,
    p_shipping_name: details.shippingName,
    p_shipping_address: details.shippingAddress,
    p_shipping_cents: details.shippingCents,
    p_tax_cents: details.taxCents,
    p_total_cents: details.totalCents,
  });
  if (error) throw new Error(`mark_order_paid: ${error.message}`);

  if (data === "not_found") {
    // Money was taken for an order this database does not know. Retrying cannot fix
    // that, so acknowledge the event and raise it for a person to look at.
    reportCheckoutProblem("paid session without an order", "Order not found", { order_id: orderId, event_id: eventId });
    return false;
  }
  if (data === "paid_needs_review") {
    reportCheckoutProblem("order needs review", "Paid after the stock hold ended; an item may be oversold", {
      order_id: orderId,
      event_id: eventId,
    });
  }
  return data !== "already_paid";
}

async function release(
  admin: SupabaseClient,
  session: Stripe.Checkout.Session,
  status: "expired" | "cancelled",
): Promise<boolean> {
  const orderId = orderIdFromSession(session);
  if (!orderId) return false;

  const { data, error } = await admin.rpc("release_order", { p_order_id: orderId, p_status: status });
  if (error) throw new Error(`release_order: ${error.message}`);
  // false means the order was not pending any more (already paid or released): nothing changed.
  return data === true;
}
