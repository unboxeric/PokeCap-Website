"use server";

import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/auth/session";
import { MAX_QUANTITY_PER_LINE } from "@/lib/cart/limits";
import { getProductsByIdsFresh } from "@/lib/catalog/queries";
import { publicEnv, serverFeatures } from "@/lib/env.server";
import { tooManyRequestsMessage } from "@/lib/forms/form-state";
import { rateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { getStripe, stripeAutomaticTax } from "@/lib/stripe/client";
import { buildCheckoutSessionParams, checkoutIdempotencyKey } from "@/lib/stripe/session-params";
import { getAdminSupabase } from "@/lib/supabase/admin";
import {
  GENERIC_CHECKOUT_ERROR,
  orderErrorMessage,
  parseOrderError,
  shouldRefreshCart,
  type OrderErrorProduct,
} from "./errors";
import { holdMinutes, stripeExpiresAt } from "./hold";
import { reportCheckoutProblem } from "./report";
import { checkoutLinesSchema, isUuid, pendingOrderSchema, type PendingOrder } from "./schema";
import { quoteShipping } from "./shipping";

export type StartCheckoutResult =
  | { ok: true; url: string }
  | {
      ok: false;
      /** "closed": the shop is not taking payments. "stock": the cart no longer matches what is available. */
      reason: "closed" | "invalid" | "rate-limited" | "stock" | "error";
      message: string;
      /** True when the cart page should re-check prices and stock. */
      refreshCart?: boolean;
    };

const CLOSED_MESSAGE =
  "Checkout is not open yet. The shop is in preview, so you can browse and fill a cart, but no payment can be taken.";

/**
 * Remembers this browser's unfinished checkout, so that going back to the
 * cart and checking out again releases the first hold instead of leaving the
 * shopper locked out of their own card. httpOnly: page scripts cannot read it.
 */
const PENDING_COOKIE = "pokecap_checkout";

const fail = (
  reason: Exclude<StartCheckoutResult, { ok: true }>["reason"],
  message: string,
  refreshCart = false,
): StartCheckoutResult => ({ ok: false, reason, message, refreshCart });

/**
 * Starts a Stripe Checkout for the given cart lines and returns the address
 * of the payment page.
 *
 * The browser sends product IDs and quantities only. Prices and stock are
 * read from the database, which also places a time-limited hold on the stock.
 * Nothing here marks an order as paid: only the Stripe webhook does that.
 *
 * Server Actions are public endpoints, so every input is validated and the
 * call is rate limited. Guest checkout is allowed, so no sign-in is required.
 */
export async function startCheckout(lines: unknown): Promise<StartCheckoutResult> {
  try {
    return await run(lines);
  } catch (error) {
    reportCheckoutProblem("startCheckout", error);
    return fail("error", GENERIC_CHECKOUT_ERROR);
  }
}

async function run(input: unknown): Promise<StartCheckoutResult> {
  const parsed = checkoutLinesSchema.safeParse(input);
  if (!parsed.success) {
    return fail("invalid", "We could not read your cart. Please reload the page and try again.", true);
  }

  const stripe = getStripe();
  const admin = getAdminSupabase();
  if (!serverFeatures.checkoutOpen || !stripe || !admin) return fail("closed", CLOSED_MESSAGE);

  const session = await getSession();
  const limit = await rateLimit("checkout", session.userId ?? (await getClientIp()));
  if (!limit.success) return fail("rate-limited", tooManyRequestsMessage(limit.retryAfter));

  const jar = await cookies();
  await releasePreviousCheckout(admin, stripe, jar.get(PENDING_COOKIE)?.value, session.userId);

  const email = session.userId ? await profileEmail(admin, session.userId) : null;
  const minutes = holdMinutes();

  // Prices the cart and holds the stock in one database transaction.
  const { data, error } = await admin.rpc("create_pending_order", {
    p_items: parsed.data.map((line) => ({ product_id: line.productId, quantity: line.quantity })),
    p_clerk_user_id: session.userId,
    p_email: email,
    p_reservation_minutes: minutes,
    p_max_per_line: MAX_QUANTITY_PER_LINE,
  });

  if (error) {
    const orderError = parseOrderError(error.message);
    if (orderError.code === "unknown") {
      reportCheckoutProblem("create_pending_order", error.message, { code: error.code });
      return fail("error", GENERIC_CHECKOUT_ERROR);
    }
    const product = orderError.productId ? await describeProduct(orderError.productId) : null;
    return fail("stock", orderErrorMessage(orderError, product), shouldRefreshCart(orderError));
  }

  const order = pendingOrderSchema.safeParse(data);
  if (!order.success) {
    reportCheckoutProblem("create_pending_order", "Unexpected result shape");
    await releaseHold(admin, orderIdFrom(data));
    return fail("error", GENERIC_CHECKOUT_ERROR);
  }

  const url = await createPaymentPage(stripe, admin, order.data, email);
  if (!url) {
    await releaseHold(admin, order.data.order_id);
    return fail("error", GENERIC_CHECKOUT_ERROR);
  }

  jar.set(PENDING_COOKIE, order.data.order_id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: minutes * 60,
  });

  return { ok: true, url };
}

/** Creates the Stripe session and links it to the order. Returns null if anything fails. */
async function createPaymentPage(
  stripe: Stripe,
  admin: SupabaseClient,
  order: PendingOrder,
  email: string | null,
): Promise<string | null> {
  const shipping = quoteShipping({
    subtotalCents: order.subtotal_cents,
    categories: order.items.map((item) => item.category),
  });
  if (!shipping) return null;

  let checkout: Stripe.Checkout.Session;
  try {
    checkout = await stripe.checkout.sessions.create(
      buildCheckoutSessionParams({
        order,
        shipping,
        shipsTo: siteConfig.commerce.shipsTo,
        siteUrl: publicEnv.siteUrl,
        customerEmail: email,
        expiresAt: stripeExpiresAt(Date.now()),
        automaticTax: stripeAutomaticTax,
      }),
      { idempotencyKey: checkoutIdempotencyKey(order.order_id) },
    );
  } catch (error) {
    reportCheckoutProblem("stripe.checkout.sessions.create", error, { order_id: order.order_id });
    return null;
  }

  // The success page finds the order through this column.
  const { error } = await admin
    .from("orders")
    .update({ stripe_checkout_session_id: checkout.id })
    .eq("id", order.order_id)
    .eq("status", "pending");

  if (error || !isHttpsUrl(checkout.url)) {
    reportCheckoutProblem("link order to session", error?.message ?? "Stripe returned no payment page", {
      order_id: order.order_id,
    });
    // Close the payment page so nobody can pay for an order we are about to cancel.
    await stripe.checkout.sessions.expire(checkout.id).catch(() => undefined);
    return null;
  }

  return checkout.url;
}

function isHttpsUrl(value: string | null): value is string {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function orderIdFrom(data: unknown): string | null {
  const id = (data as { order_id?: unknown } | null)?.order_id;
  return isUuid(id) ? id : null;
}

/** Gives the held stock back after a checkout could not be started. */
async function releaseHold(admin: SupabaseClient, orderId: string | null): Promise<void> {
  if (!orderId) return;
  const { error } = await admin.rpc("release_order", { p_order_id: orderId, p_status: "cancelled" });
  // If this fails the hold still ends by itself when the reservation runs out.
  if (error) reportCheckoutProblem("release_order", error.message, { order_id: orderId });
}

/**
 * If this browser already has an unfinished checkout, close it and free its
 * stock before starting a new one. Best effort: a failure here never blocks
 * the new checkout.
 */
async function releasePreviousCheckout(
  admin: SupabaseClient,
  stripe: Stripe,
  previousOrderId: string | undefined,
  userId: string | null,
): Promise<void> {
  if (!isUuid(previousOrderId)) return;
  try {
    const { data: previous } = await admin
      .from("orders")
      .select("id, status, clerk_user_id, stripe_checkout_session_id")
      .eq("id", previousOrderId)
      .maybeSingle();

    if (!previous || previous.status !== "pending") return;
    // An order that belongs to an account can only be let go by that account.
    if (previous.clerk_user_id && previous.clerk_user_id !== userId) return;

    if (typeof previous.stripe_checkout_session_id === "string") {
      // Stripe refuses to expire a session that has been paid. In that case the
      // order must stay as it is and the webhook will mark it paid.
      await stripe.checkout.sessions.expire(previous.stripe_checkout_session_id);
    }
    await releaseHold(admin, previousOrderId);
  } catch {
    // Paid, already expired, or Stripe unreachable: leave the old order to the webhook.
  }
}

const EMAIL = z.email().max(320);

/** The signed-in shopper's email, to pre-fill the payment page. */
async function profileEmail(admin: SupabaseClient, userId: string): Promise<string | null> {
  const { data } = await admin.from("profiles").select("email").eq("clerk_user_id", userId).maybeSingle();
  const parsed = EMAIL.safeParse(data?.email);
  return parsed.success ? parsed.data : null;
}

/** Name and current stock of a listing, for an error message. Null when it is no longer on sale. */
async function describeProduct(productId: string): Promise<OrderErrorProduct | null> {
  try {
    const [product] = await getProductsByIdsFresh([productId]);
    return product ? { name: product.name, available: product.available } : null;
  } catch {
    return null;
  }
}
