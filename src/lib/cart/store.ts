import type { Product } from "@/lib/catalog/types";
import { MAX_LINES, MAX_QUANTITY_PER_LINE, quantityLimit } from "./limits";
import { lineFromProduct, parseStoredLine, type CartLine } from "./line";
import { reconcileCart, type CartChange } from "./reconcile";

/**
 * Client-side cart, persisted in localStorage.
 *
 * The cart only remembers what the shopper picked. Prices and stock stored
 * here are display snapshots: the server re-reads every product from the
 * database when a checkout is created, so nothing in this file is trusted.
 */

export { MAX_LINES, MAX_QUANTITY_PER_LINE, lineFromProduct };
export type { CartLine };

export interface CartState {
  lines: CartLine[];
}

export const CART_STORAGE_KEY = "pokecap.cart.v1";

const EMPTY: CartState = Object.freeze({ lines: [] }) as CartState;

let state: CartState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

const isBrowser = () => typeof window !== "undefined";

function read(): CartState {
  if (!isBrowser()) return EMPTY;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    const lines = (parsed as { lines?: unknown })?.lines;
    if (!Array.isArray(lines)) return EMPTY;
    const seen = new Set<string>();
    const parsedLines: CartLine[] = [];
    for (const entry of lines) {
      const line = parseStoredLine(entry);
      // One line per listing, even if storage was edited by hand.
      if (!line || seen.has(line.productId)) continue;
      seen.add(line.productId);
      parsedLines.push(line);
      if (parsedLines.length >= MAX_LINES) break;
    }
    return { lines: parsedLines };
  } catch {
    return EMPTY;
  }
}

function write(next: CartState) {
  state = next;
  if (isBrowser()) {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be full or blocked (private mode). The cart still works for this tab.
    }
  }
  listeners.forEach((listener) => listener());
}

function ensureLoaded() {
  if (loaded || !isBrowser()) return;
  loaded = true;
  state = read();
  window.addEventListener("storage", (event) => {
    if (event.key !== CART_STORAGE_KEY) return;
    state = read();
    listeners.forEach((listener) => listener());
  });
}

const limitFor = quantityLimit;

export type AddResult = { ok: true; quantity: number } | { ok: false; reason: "sold-out" | "limit" | "cart-full" };

export const cartStore = {
  subscribe(listener: () => void) {
    ensureLoaded();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot(): CartState {
    ensureLoaded();
    return state;
  },
  /** The server always renders an empty cart; the real one appears after hydration. */
  getServerSnapshot(): CartState {
    return EMPTY;
  },

  add(product: Product, quantity = 1): AddResult {
    ensureLoaded();
    const limit = limitFor(product.available);
    if (limit === 0) return { ok: false, reason: "sold-out" };

    const existing = state.lines.find((line) => line.productId === product.id);
    if (existing) {
      if (existing.quantity >= limit) return { ok: false, reason: "limit" };
      const nextQuantity = Math.min(limit, existing.quantity + quantity);
      write({
        lines: state.lines.map((line) =>
          line.productId === product.id ? { ...lineFromProduct(product, nextQuantity) } : line,
        ),
      });
      return { ok: true, quantity: nextQuantity };
    }

    if (state.lines.length >= MAX_LINES) return { ok: false, reason: "cart-full" };
    const nextQuantity = Math.min(limit, Math.max(1, quantity));
    write({ lines: [...state.lines, lineFromProduct(product, nextQuantity)] });
    return { ok: true, quantity: nextQuantity };
  },

  setQuantity(productId: string, quantity: number) {
    ensureLoaded();
    if (quantity <= 0) return cartStore.remove(productId);
    write({
      lines: state.lines.map((line) =>
        line.productId === productId
          ? { ...line, quantity: Math.max(1, Math.min(limitFor(line.maxQuantity) || 1, Math.trunc(quantity))) }
          : line,
      ),
    });
  },

  remove(productId: string) {
    ensureLoaded();
    write({ lines: state.lines.filter((line) => line.productId !== productId) });
  },

  clear() {
    ensureLoaded();
    write({ lines: [] });
  },

  /**
   * Replace snapshots with fresh server data (price or stock may have changed).
   * Returns what changed so the page can tell the shopper.
   */
  refresh(products: Product[], checkedIds?: readonly string[]): CartChange[] {
    ensureLoaded();
    const { lines, changes } = reconcileCart(state.lines, products, checkedIds);
    write({ lines });
    return changes;
  },

  /** Test helper: forget everything, including the "loaded" flag. */
  __reset() {
    state = EMPTY;
    loaded = false;
    listeners.clear();
  },
};

export function cartCount(cart: CartState) {
  return cart.lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function cartSubtotalCents(cart: CartState) {
  return cart.lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
}
