import { MAX_LINES, MAX_QUANTITY_PER_LINE } from "@/lib/cart/limits";
import { isUuid } from "./schema";

/**
 * Turns the short error codes raised by the create_pending_order database
 * function into sentences a shopper can act on.
 */

export type OrderErrorCode =
  | "insufficient_stock"
  | "invalid_quantity"
  | "empty_cart"
  | "cart_too_large"
  | "mixed_currency"
  | "order_too_large"
  | "unknown";

export interface OrderError {
  code: OrderErrorCode;
  /** The listing the error is about, when the database named one. */
  productId: string | null;
}

const KNOWN: readonly OrderErrorCode[] = [
  "insufficient_stock",
  "invalid_quantity",
  "empty_cart",
  "cart_too_large",
  "mixed_currency",
  "order_too_large",
];

/** Parses messages such as "insufficient_stock:0b0e…" or "empty_cart". */
export function parseOrderError(message: string | null | undefined): OrderError {
  const [rawCode = "", rawId = ""] = (message ?? "").trim().split(":", 2);
  const code = KNOWN.find((known) => known === rawCode.trim()) ?? "unknown";
  const productId = isUuid(rawId.trim()) ? rawId.trim() : null;
  return { code, productId };
}

export interface OrderErrorProduct {
  name: string;
  /** Units that can be bought right now. */
  available: number;
}

export const GENERIC_CHECKOUT_ERROR =
  "Something went wrong starting your checkout, and you have not been charged. Please try again in a moment.";

export function orderErrorMessage(error: OrderError, product?: OrderErrorProduct | null): string {
  const name = product?.name ?? "One of the items in your cart";

  switch (error.code) {
    case "insufficient_stock": {
      if (!product)
        return `${name} is no longer available. We have updated your cart, so please check it and try again.`;
      if (product.available <= 0) {
        return `${name} just sold out, or the last copy is being held in someone else's checkout. We have taken it out of your cart.`;
      }
      return product.available === 1
        ? `Only 1 ${name} is left. We have updated your cart, so please check it and try again.`
        : `Only ${product.available} of ${name} are left. We have updated your cart, so please check it and try again.`;
    }
    case "invalid_quantity":
      return `You can buy up to ${MAX_QUANTITY_PER_LINE} of ${product?.name ?? "one listing"} in a single order. Please lower the quantity and try again.`;
    case "empty_cart":
      return "Your cart is empty, so there is nothing to check out yet.";
    case "cart_too_large":
      return `An order can hold up to ${MAX_LINES} different listings. Please split this one into two orders.`;
    case "mixed_currency":
      return "Your cart mixes items priced in different currencies, which we cannot take in one payment. Please contact us and we will sort it out.";
    case "order_too_large":
      return "This order is larger than we can take online. Please contact us and we will arrange it with you directly.";
    default:
      return GENERIC_CHECKOUT_ERROR;
  }
}

/** Errors after which the cart should be re-checked against the latest stock. */
export function shouldRefreshCart(error: OrderError): boolean {
  return error.code === "insufficient_stock" || error.code === "invalid_quantity";
}
