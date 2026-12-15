/**
 * Shapes used by the account area. They mirror the customer-visible columns
 * in supabase/migrations (never the private ones, such as admin notes).
 *
 * No "server-only" import, so components and tests can share these.
 */

export const ORDER_STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled", "expired", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SUBMISSION_STATUSES = ["new", "reviewing", "offer_sent", "accepted", "declined", "completed"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export interface Profile {
  displayName: string | null;
  email: string | null;
  marketingOptIn: boolean;
}

export interface OrderItem {
  id: string;
  /** The listing's name when the order was placed, so later edits do not rewrite history. */
  productName: string;
  /** Price of one, in minor units (cents). */
  unitPriceCents: number;
  quantity: number;
}

/** One row of the orders list. */
export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  currency: string;
  totalCents: number;
  createdAt: string;
  /** How many things were bought (quantities added up). */
  itemCount: number;
  /** How many different listings the order holds. */
  lineCount: number;
  /** Up to three item names, for a one-line reminder of what the order was. */
  itemNames: string[];
}

export interface ShippingAddress {
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
}

/** Everything the order page shows. */
export interface Order extends OrderSummary {
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  paidAt: string | null;
  shippedAt: string | null;
  shippingName: string | null;
  shippingAddress: ShippingAddress | null;
  trackingNumber: string | null;
  /** Only ever an http(s) address; anything else is dropped by the mapper. */
  trackingUrl: string | null;
  items: OrderItem[];
}

export interface SellRequest {
  id: string;
  collectionType: string;
  estimatedCount: number | null;
  description: string;
  status: SubmissionStatus;
  /** Our offer in minor units (cents), once one has been made. */
  offerCents: number | null;
  createdAt: string;
  updatedAt: string;
}
