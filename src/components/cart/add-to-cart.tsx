"use client";

import type { Product } from "@/lib/catalog/types";

/**
 * "Add to cart" control for a product. Placeholder: the cart feature replaces
 * this with the working control (quantity, stock limits, opens the drawer).
 */
export function AddToCart({ product, size = "lg" }: { product: Product; size?: "md" | "lg" }) {
  void product;
  void size;
  return null;
}
