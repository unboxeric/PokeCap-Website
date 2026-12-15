import { siteConfig } from "@/config/site";
import {
  ORDER_STATUSES,
  SUBMISSION_STATUSES,
  type Order,
  type OrderItem,
  type OrderStatus,
  type OrderSummary,
  type Profile,
  type SellRequest,
  type ShippingAddress,
  type SubmissionStatus,
} from "./types";

/**
 * Turns database rows into the shapes the account pages use.
 *
 * Pure functions with no "server-only" import, so they can be unit tested.
 * Each column list below names exactly the columns the signed-in customer is
 * granted in supabase/migrations: asking for any other column (or for "*")
 * is refused by the database.
 */

export const PROFILE_COLUMNS = "display_name, email, marketing_opt_in";

export const ORDER_ITEM_COLUMNS = "id, product_name, unit_price_cents, quantity";

export const ORDER_SUMMARY_COLUMNS = `id, order_number, status, currency, total_cents, created_at, order_items(product_name, quantity)`;

export const ORDER_COLUMNS = `id, order_number, status, currency, subtotal_cents, shipping_cents, tax_cents, total_cents, shipping_name, shipping_address, tracking_number, tracking_url, paid_at, shipped_at, created_at, order_items(${ORDER_ITEM_COLUMNS})`;

export const SELL_REQUEST_COLUMNS =
  "id, collection_type, estimated_count, description, status, offer_cents, created_at, updated_at";

export interface ProfileRow {
  display_name: string | null;
  email: string | null;
  marketing_opt_in: boolean | null;
}

export interface OrderItemRow {
  id: string;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
}

export interface OrderSummaryRow {
  id: string;
  order_number: string;
  status: string;
  currency: string | null;
  total_cents: number;
  created_at: string;
  order_items: { product_name: string; quantity: number }[] | null;
}

export interface OrderRow extends Omit<OrderSummaryRow, "order_items"> {
  subtotal_cents: number;
  shipping_cents: number;
  tax_cents: number;
  shipping_name: string | null;
  shipping_address: unknown;
  tracking_number: string | null;
  tracking_url: string | null;
  paid_at: string | null;
  shipped_at: string | null;
  order_items: OrderItemRow[] | null;
}

export interface SellRequestRow {
  id: string;
  collection_type: string;
  estimated_count: number | null;
  description: string;
  status: string;
  offer_cents: number | null;
  created_at: string;
  updated_at: string;
}

const isOrderStatus = (value: string): value is OrderStatus => (ORDER_STATUSES as readonly string[]).includes(value);

const isSubmissionStatus = (value: string): value is SubmissionStatus =>
  (SUBMISSION_STATUSES as readonly string[]).includes(value);

const currencyOf = (value: string | null) => (value ?? siteConfig.commerce.currency).toUpperCase();

/**
 * A link is only shown when it is a normal web address. This keeps a typing
 * slip or a "javascript:" address in the tracking field from ever becoming a
 * clickable link on a customer's order page.
 */
export function safeExternalUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

const textOrNull = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** Reads the address Stripe collected at checkout (stored as JSON on the order). */
export function mapShippingAddress(value: unknown): ShippingAddress | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const address: ShippingAddress = {
    line1: textOrNull(source.line1),
    line2: textOrNull(source.line2),
    city: textOrNull(source.city),
    state: textOrNull(source.state),
    postalCode: textOrNull(source.postal_code),
    country: textOrNull(source.country),
  };
  return Object.values(address).some(Boolean) ? address : null;
}

export function mapProfileRow(row: ProfileRow): Profile {
  return {
    displayName: textOrNull(row.display_name),
    email: textOrNull(row.email),
    marketingOptIn: Boolean(row.marketing_opt_in),
  };
}

export function mapOrderItemRow(row: OrderItemRow): OrderItem {
  return {
    id: row.id,
    productName: row.product_name,
    unitPriceCents: row.unit_price_cents,
    quantity: row.quantity,
  };
}

function summarise(row: Omit<OrderSummaryRow, "order_items">, items: { product_name: string; quantity: number }[]) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    // An unknown status (a newer database than this code) reads as "pending" rather than breaking the page.
    status: isOrderStatus(row.status) ? row.status : ("pending" as const),
    currency: currencyOf(row.currency),
    totalCents: row.total_cents,
    createdAt: row.created_at,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    lineCount: items.length,
    itemNames: items.slice(0, 3).map((item) => item.product_name),
  } satisfies OrderSummary;
}

export function mapOrderSummaryRow(row: OrderSummaryRow): OrderSummary {
  return summarise(row, row.order_items ?? []);
}

export function mapOrderRow(row: OrderRow): Order {
  const items = row.order_items ?? [];
  return {
    ...summarise(row, items),
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    taxCents: row.tax_cents,
    paidAt: row.paid_at,
    shippedAt: row.shipped_at,
    shippingName: textOrNull(row.shipping_name),
    shippingAddress: mapShippingAddress(row.shipping_address),
    trackingNumber: textOrNull(row.tracking_number),
    trackingUrl: safeExternalUrl(row.tracking_url),
    items: items.map(mapOrderItemRow),
  };
}

export function mapSellRequestRow(row: SellRequestRow): SellRequest {
  return {
    id: row.id,
    collectionType: row.collection_type,
    estimatedCount: row.estimated_count,
    description: row.description,
    status: isSubmissionStatus(row.status) ? row.status : "new",
    offerCents: row.offer_cents,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
