import { siteConfig } from "@/config/site";
import type { Order, OrderStatus, SubmissionStatus } from "./types";

/**
 * How order and sell-request statuses are worded and ordered for customers.
 * Pure (no "server-only"), so it can be unit tested and used anywhere.
 */

/** Matches ChipTone in src/components/ui/chip.tsx. */
type Tone = "paper" | "aqua" | "butter" | "caramel" | "leaf" | "berry";

interface StatusWording {
  label: string;
  /** One plain sentence saying what the status means for the customer. */
  detail: string;
  tone: Tone;
}

export const orderStatusWording: Record<OrderStatus, StatusWording> = {
  pending: {
    label: "Awaiting payment",
    detail: "This order has not been paid for yet.",
    tone: "paper",
  },
  paid: {
    label: "Paid",
    detail: "We have your payment and your order is waiting to be shipped.",
    tone: "aqua",
  },
  shipped: {
    label: "Shipped",
    detail: "Your order is on its way.",
    tone: "butter",
  },
  delivered: {
    label: "Delivered",
    detail: "Your order has been delivered.",
    tone: "leaf",
  },
  cancelled: {
    label: "Cancelled",
    detail: "This order was cancelled.",
    tone: "paper",
  },
  expired: {
    label: "Not completed",
    detail: "This checkout was not finished, so nothing was charged.",
    tone: "paper",
  },
  refunded: {
    label: "Refunded",
    detail: "This order was refunded.",
    tone: "caramel",
  },
};

export const submissionStatusWording: Record<SubmissionStatus, StatusWording> = {
  new: {
    label: "Received",
    detail: "We have your request and have not looked through it yet.",
    tone: "paper",
  },
  reviewing: {
    label: "Being reviewed",
    detail: "We are looking through what you sent.",
    tone: "aqua",
  },
  offer_sent: {
    label: "Offer made",
    detail: "We have made you an offer.",
    tone: "butter",
  },
  accepted: {
    label: "Offer accepted",
    detail: "You accepted our offer.",
    tone: "leaf",
  },
  declined: {
    label: "Closed",
    detail: "This request was closed without a sale.",
    tone: "paper",
  },
  completed: {
    label: "Completed",
    detail: "This sale is complete.",
    tone: "leaf",
  },
};

export type TimelineState = "done" | "next" | "later";

export interface TimelineStep {
  key: string;
  label: string;
  state: TimelineState;
  /** ISO timestamp of when the step happened, when the order records one. */
  at: string | null;
}

/** The spoken and printed word for each state, so it is never shown by colour alone. */
export const timelineStateLabel: Record<TimelineState, string> = {
  done: "Done",
  next: "Next",
  later: "Later",
};

type TimelineOrder = Pick<Order, "status" | "createdAt" | "paidAt" | "shippedAt">;

/**
 * The steps an order goes through, oldest first, each marked done, next or
 * later. An order that was cancelled, refunded or never paid for ends with a
 * step saying so, and the steps it never reached are left out.
 */
export function orderTimeline(order: TimelineOrder): TimelineStep[] {
  const { status } = order;
  const paid = Boolean(order.paidAt) || status === "paid" || status === "shipped" || status === "delivered";
  const shipped = Boolean(order.shippedAt) || status === "shipped" || status === "delivered";
  const delivered = status === "delivered";

  const reached: TimelineStep[] = [{ key: "placed", label: "Order placed", state: "done", at: order.createdAt }];
  if (paid) reached.push({ key: "paid", label: "Payment received", state: "done", at: order.paidAt });
  if (shipped) reached.push({ key: "shipped", label: "Shipped", state: "done", at: order.shippedAt });
  if (delivered) reached.push({ key: "delivered", label: "Delivered", state: "done", at: null });

  if (status === "cancelled" || status === "refunded" || status === "expired") {
    return [...reached, { key: status, label: orderStatusWording[status].label, state: "done", at: null }];
  }

  const ahead: Omit<TimelineStep, "state">[] = [];
  if (!paid) ahead.push({ key: "paid", label: "Payment received", at: null });
  if (!shipped) ahead.push({ key: "shipped", label: "Shipped", at: null });
  if (!delivered) ahead.push({ key: "delivered", label: "Delivered", at: null });

  return [...reached, ...ahead.map((step, index) => ({ ...step, state: index === 0 ? ("next" as const) : ("later" as const) }))];
}

/** "15 Dec 2026"-style date in the shop's locale. Returns "" for a missing or unreadable date. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  // A fixed time zone, so the server and the browser always print the same day.
  return new Intl.DateTimeFormat(siteConfig.formatLocale, { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

/** The value for a <time datetime="…"> attribute: the day only. */
export function dateAttribute(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
}
