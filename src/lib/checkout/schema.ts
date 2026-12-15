import { z } from "zod";
import { PRODUCT_CATEGORIES } from "@/lib/catalog/types";
import { MAX_LINES, MAX_QUANTITY_PER_LINE } from "@/lib/cart/limits";

/**
 * What the browser may send to start a checkout: which listings and how many.
 * There is deliberately no price field. Prices come from the database.
 */
export const checkoutLineSchema = z.strictObject({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_LINE),
});

export const checkoutLinesSchema = z.array(checkoutLineSchema).min(1).max(MAX_LINES);

export type CheckoutLineInput = z.infer<typeof checkoutLineSchema>;

/** The value returned by the create_pending_order database function. */
export const pendingOrderSchema = z.object({
  order_id: z.uuid(),
  order_number: z.string().min(1).max(24),
  currency: z.string().regex(/^[A-Z]{3}$/),
  subtotal_cents: z.number().int().min(0),
  items: z
    .array(
      z.object({
        product_id: z.uuid(),
        name: z.string().min(1),
        slug: z.string().min(1),
        category: z.enum(PRODUCT_CATEGORIES),
        set_name: z.string().nullable(),
        card_number: z.string().nullable(),
        image_url: z.string().nullable(),
        unit_price_cents: z.number().int().min(0),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1),
});

export type PendingOrder = z.infer<typeof pendingOrderSchema>;

const UUID = z.uuid();

/** True for a well-formed UUID. Used before any ID from outside reaches the database. */
export function isUuid(value: unknown): value is string {
  return UUID.safeParse(value).success;
}

/**
 * Stripe Checkout Session IDs look like "cs_test_a1B2..." or "cs_live_a1B2...".
 * Checking the shape first means junk in the address bar never reaches Stripe.
 */
export function isCheckoutSessionId(value: unknown): value is string {
  return typeof value === "string" && /^cs_(test|live)_[A-Za-z0-9]{8,240}$/.test(value);
}
