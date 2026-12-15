import type { Product, ProductFilters, ProductPage, ProductSort } from "./types";
import { DEFAULT_PAGE_SIZE } from "./types";

export const MAX_PAGE_SIZE = 48;

/** Normalise paging input so callers can pass through raw query values. */
export function resolvePaging(filters: ProductFilters) {
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.trunc(filters.pageSize ?? DEFAULT_PAGE_SIZE)));
  const page = Math.max(1, Math.trunc(filters.page ?? 1));
  return { page, pageSize };
}

const sorters: Record<ProductSort, (a: Product, b: Product) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  "price-asc": (a, b) => a.priceCents - b.priceCents,
  "price-desc": (a, b) => b.priceCents - a.priceCents,
  name: (a, b) => a.name.localeCompare(b.name),
};

/**
 * Pure, in-memory filtering used for the sample catalogue (demo mode).
 * The database path in queries.ts applies the same rules in SQL.
 */
export function filterProducts(all: readonly Product[], filters: ProductFilters = {}): ProductPage {
  const { page, pageSize } = resolvePaging(filters);
  const query = filters.q?.trim().toLowerCase();

  const matches = all.filter((product) => {
    if (filters.category && product.category !== filters.category) return false;
    if (filters.set && product.setName !== filters.set) return false;
    if (filters.condition && product.condition !== filters.condition) return false;
    if (filters.minPriceCents !== undefined && product.priceCents < filters.minPriceCents) return false;
    if (filters.maxPriceCents !== undefined && product.priceCents > filters.maxPriceCents) return false;
    if (filters.inStock && product.available <= 0) return false;
    if (query) {
      const haystack = [product.name, product.setName, product.cardNumber, product.rarity]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!query.split(/\s+/).every((term) => haystack.includes(term))) return false;
    }
    return true;
  });

  const sorted = [...matches].sort(sorters[filters.sort ?? "newest"]);
  const total = sorted.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;

  return { items: sorted.slice(start, start + pageSize), total, page, pageSize, pageCount };
}
