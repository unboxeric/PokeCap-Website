"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics/track";

/**
 * Records a search once per search term, along with how many listings it
 * found (a search that finds nothing is the most useful one to know about).
 * Renders nothing.
 */
export function SearchTracker({ query, results }: { query: string; results: number }) {
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (!query) {
      lastTracked.current = null;
      return;
    }
    if (lastTracked.current === query) return;
    lastTracked.current = query;
    track("search_performed", { query, results });
  }, [query, results]);

  return null;
}

interface ProductViewTrackerProps {
  productId: string;
  slug: string;
  category: string;
  priceCents: number;
  currency: string;
  inStock: boolean;
}

/** Records that a product page was looked at, once per visit to the page. Renders nothing. */
export function ProductViewTracker({
  productId,
  slug,
  category,
  priceCents,
  currency,
  inStock,
}: ProductViewTrackerProps) {
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (lastTracked.current === productId) return;
    lastTracked.current = productId;
    track("product_viewed", {
      product_id: productId,
      slug,
      category,
      price_cents: priceCents,
      currency,
      in_stock: inStock,
    });
  }, [productId, slug, category, priceCents, currency, inStock]);

  return null;
}
