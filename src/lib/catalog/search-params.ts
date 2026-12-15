import { z } from "zod";
import { formatMoney } from "@/lib/utils";
import {
  CARD_CONDITIONS,
  DEFAULT_PAGE_SIZE,
  PRODUCT_CATEGORIES,
  SORT_OPTIONS,
  categoryLabels,
  conditionLabels,
  type CardCondition,
  type ProductCategory,
  type ProductFilters,
  type ProductSort,
} from "./types";

/**
 * The shop page keeps ALL of its state in the address bar, so a filtered view
 * can be bookmarked, shared and reached without JavaScript. This file is the
 * one place that turns those URL values into something trustworthy (and back).
 *
 * Everything in a URL is typed by a stranger: parsing never throws, it falls
 * back to "no filter" and clamps numbers and lengths.
 */

export const SHOP_PATH = "/shop";

/** Limits on what a URL may ask for. */
export const MAX_SEARCH_LENGTH = 80;
export const MAX_SET_LENGTH = 120;
/** Highest price filter, in whole currency units. Matches the database limit on price_cents. */
export const MAX_PRICE = 1_000_000;
export const MAX_PAGE = 500;

export const DEFAULT_SORT: ProductSort = "newest";

/** The shop page's state, as read from the URL. */
export interface ShopQuery {
  category: ProductCategory | null;
  /** Search words, tidied. Empty string when there is no search. */
  q: string;
  set: string | null;
  condition: CardCondition | null;
  /** Inclusive price bounds in major units (dollars), at most two decimals. */
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  sort: ProductSort;
  page: number;
}

export const EMPTY_SHOP_QUERY: ShopQuery = {
  category: null,
  q: "",
  set: null,
  condition: null,
  minPrice: null,
  maxPrice: null,
  inStock: false,
  sort: DEFAULT_SORT,
  page: 1,
};

/** What Next.js hands a page as `await searchParams`. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

/** Collapse whitespace and drop control characters. */
function tidy(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Read a price typed by a person: "25", "25.5", "$1,250.00".
 * Returns null for anything that is not a plain, non-negative amount.
 */
export function parsePriceInput(value: string | null | undefined): number | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\s,$]/g, "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.min(MAX_PRICE, Number(cleaned));
}

/** True when a price box holds something we cannot read (empty is fine: it means "no limit"). */
export function isUnreadablePrice(value: string): boolean {
  return value.trim() !== "" && parsePriceInput(value) === null;
}

const price = z
  .string()
  .transform((value) => parsePriceInput(value))
  .catch(null);

const shopSearchSchema = z.object({
  category: z.enum(PRODUCT_CATEGORIES).nullable().catch(null),
  q: z
    .string()
    .transform((value) => tidy(value).slice(0, MAX_SEARCH_LENGTH).trim())
    .catch(""),
  set: z.string().transform(tidy).pipe(z.string().min(1).max(MAX_SET_LENGTH)).nullable().catch(null),
  // Accept "nm" as well as "NM": people type URLs by hand.
  condition: z
    .string()
    .transform((value) => value.trim().toUpperCase())
    .pipe(z.enum(CARD_CONDITIONS))
    .nullable()
    .catch(null),
  min: price,
  max: price,
  stock: z
    .literal("in")
    .transform(() => true)
    .catch(false),
  sort: z.enum(SORT_OPTIONS).catch(DEFAULT_SORT),
  page: z
    .string()
    .regex(/^\d{1,6}$/)
    .transform((value) => Math.min(MAX_PAGE, Math.max(1, Number(value))))
    .catch(1),
});

/** A repeated key (?q=a&q=b) arrives as an array: the first value wins. */
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Turn raw URL search params into a safe, clamped ShopQuery. Never throws. */
export function parseShopSearchParams(raw: RawSearchParams | URLSearchParams): ShopQuery {
  const read = (key: string) => (raw instanceof URLSearchParams ? (raw.get(key) ?? undefined) : firstValue(raw[key]));

  const parsed = shopSearchSchema.parse({
    category: read("category") ?? null,
    q: read("q") ?? "",
    set: read("set") ?? null,
    condition: read("condition") ?? null,
    min: read("min") ?? "",
    max: read("max") ?? "",
    stock: read("stock"),
    sort: read("sort") ?? DEFAULT_SORT,
    page: read("page") ?? "1",
  });

  // "From 50 to 20" is almost certainly the two boxes filled in the wrong way round.
  let minPrice = parsed.min;
  let maxPrice = parsed.max;
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];

  return {
    category: parsed.category,
    q: parsed.q,
    set: parsed.set,
    condition: parsed.condition,
    minPrice,
    maxPrice,
    inStock: parsed.stock,
    sort: parsed.sort,
    page: parsed.page,
  };
}

/** How a price appears in the URL and in the price boxes: "25" or "25.50". */
export function priceParam(value: number | null): string {
  if (value === null) return "";
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

/**
 * The address for a shop view. Default values are left out so the plain
 * catalogue is always just "/shop".
 *
 * shopHref(query) is the address of exactly that view, page number included.
 * shopHref(query, change) is the address after making a change; changing
 * anything except the page number goes back to page one, because the old
 * page number no longer means anything.
 */
export function shopHref(query: ShopQuery, patch?: Partial<ShopQuery>): string {
  const next = patch ? applyShopPatch(query, patch) : query;
  const params = new URLSearchParams();

  if (next.category) params.set("category", next.category);
  if (next.q) params.set("q", next.q);
  if (next.set) params.set("set", next.set);
  if (next.condition) params.set("condition", next.condition);
  if (next.minPrice !== null) params.set("min", priceParam(next.minPrice));
  if (next.maxPrice !== null) params.set("max", priceParam(next.maxPrice));
  if (next.inStock) params.set("stock", "in");
  if (next.sort !== DEFAULT_SORT) params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));

  const search = params.toString();
  return search ? `${SHOP_PATH}?${search}` : SHOP_PATH;
}

/** Merge a change into a query, resetting to page one unless the change is itself a page change. */
export function applyShopPatch(query: ShopQuery, patch: Partial<ShopQuery>): ShopQuery {
  return { ...query, ...patch, page: patch.page ?? 1 };
}

/** The same state in the shape the catalogue data layer expects (prices in cents). */
export function toProductFilters(query: ShopQuery): ProductFilters {
  return {
    category: query.category ?? undefined,
    // Search ignores case, so lower-casing here lets "Pikachu" and "pikachu" share one cached result.
    q: query.q ? query.q.toLowerCase() : undefined,
    set: query.set ?? undefined,
    condition: query.condition ?? undefined,
    minPriceCents: query.minPrice === null ? undefined : Math.round(query.minPrice * 100),
    maxPriceCents: query.maxPrice === null ? undefined : Math.round(query.maxPrice * 100),
    inStock: query.inStock || undefined,
    sort: query.sort,
    page: query.page,
    pageSize: DEFAULT_PAGE_SIZE,
  };
}

/** True when the query narrows the catalogue at all (sorting and paging do not count). */
export function hasActiveFilters(query: ShopQuery): boolean {
  return activeFilters(query).length > 0;
}

/**
 * True when the view depends on free text or numbers a visitor typed. These
 * have endless variations, so they are the views worth rate limiting and
 * keeping out of search engines.
 */
export function isFreeFormQuery(query: ShopQuery): boolean {
  return query.q !== "" || query.minPrice !== null || query.maxPrice !== null;
}

export type ShopFilterKey = "category" | "q" | "set" | "condition" | "price" | "inStock";

export interface ActiveFilter {
  key: ShopFilterKey;
  /** What the chip says: "Set: Evolving Skies". */
  label: string;
  /** The change that removes this filter. */
  remove: Partial<ShopQuery>;
}

function priceLabel(min: number | null, max: number | null, currency?: string): string {
  const money = (value: number) => formatMoney(Math.round(value * 100), currency);
  if (min !== null && max !== null) return `${money(min)} to ${money(max)}`;
  if (min !== null) return `${money(min)} and up`;
  return `Up to ${money(max ?? 0)}`;
}

/** One entry per filter in use, in the order the chips are shown. */
export function activeFilters(query: ShopQuery, currency?: string): ActiveFilter[] {
  const filters: ActiveFilter[] = [];
  if (query.q) filters.push({ key: "q", label: `Search: “${query.q}”`, remove: { q: "" } });
  if (query.category) {
    filters.push({ key: "category", label: categoryLabels[query.category], remove: { category: null } });
  }
  if (query.set) filters.push({ key: "set", label: `Set: ${query.set}`, remove: { set: null } });
  if (query.condition) {
    filters.push({
      key: "condition",
      label: `Condition: ${conditionLabels[query.condition]}`,
      remove: { condition: null },
    });
  }
  if (query.minPrice !== null || query.maxPrice !== null) {
    filters.push({
      key: "price",
      label: `Price: ${priceLabel(query.minPrice, query.maxPrice, currency)}`,
      remove: { minPrice: null, maxPrice: null },
    });
  }
  if (query.inStock) filters.push({ key: "inStock", label: "In stock only", remove: { inStock: false } });
  return filters;
}

/** The change that clears every filter and the search, but keeps the chosen sort order. */
export const CLEAR_FILTERS: Partial<ShopQuery> = {
  category: null,
  q: "",
  set: null,
  condition: null,
  minPrice: null,
  maxPrice: null,
  inStock: false,
};

/** Heading for the results: the search, the category, or the whole catalogue. */
export function resultsHeading(query: ShopQuery): string {
  if (query.q) return `Results for “${query.q}”`;
  if (query.category) return categoryLabels[query.category];
  return "All listings";
}

export type PageSlot = number | "gap";

/**
 * Page numbers to show in the pager: always the first and last page, the
 * current page and its neighbours, with "gap" where numbers are skipped.
 * pageSlots(5, 10) -> [1, "gap", 4, 5, 6, "gap", 10]
 */
export function pageSlots(current: number, pageCount: number, neighbours = 1): PageSlot[] {
  const total = Math.max(1, Math.trunc(pageCount));
  const page = Math.min(total, Math.max(1, Math.trunc(current)));
  const wanted = new Set<number>([1, total]);
  for (let n = page - neighbours; n <= page + neighbours; n += 1) {
    if (n >= 1 && n <= total) wanted.add(n);
  }

  const sorted = [...wanted].sort((a, b) => a - b);
  const slots: PageSlot[] = [];
  let previous = 0;
  for (const n of sorted) {
    // A gap of exactly one page is shown as that page: "1 2 3" reads better than "1 … 3".
    if (n - previous === 2) slots.push(previous + 1);
    else if (n - previous > 2) slots.push("gap");
    slots.push(n);
    previous = n;
  }
  return slots;
}
