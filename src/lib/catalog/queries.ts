import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { sampleProducts } from "@/data/sample-products";
import { features } from "@/lib/env";
import { getPublicSupabase } from "@/lib/supabase/public";
import { filterProducts, resolvePaging } from "./filter";
import { PRODUCT_COLUMNS, mapProductRow, type ProductRow } from "./mappers";
import type { CatalogSource, Product, ProductFilters, ProductPage } from "./types";

/**
 * Catalogue data access layer.
 *
 * Every read goes through here. With Supabase connected the queries run
 * against the database as the anonymous role (row level security only exposes
 * active products). Without it they fall back to the bundled sample catalogue
 * so the site still works in demo mode.
 *
 * Results are cached with the "products" tag: call revalidateTag("products")
 * (or updateTag in a Server Action) after any catalogue change.
 */

export const CATALOG_TAG = "products";

export function getCatalogSource(): CatalogSource {
  return features.supabase ? "database" : "sample";
}

/** Strip characters that have meaning in PostgREST filter syntax. */
const sanitiseSearch = (value: string) =>
  value
    .replace(/[%_,()\\*"':]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

export async function listProducts(filters: ProductFilters = {}): Promise<ProductPage> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const supabase = getPublicSupabase();
  if (!supabase) return filterProducts(sampleProducts, filters);

  const { page, pageSize } = resolvePaging(filters);
  let query = supabase.from("products").select(PRODUCT_COLUMNS, { count: "exact" }).eq("status", "active");

  if (filters.category) query = query.eq("category", filters.category);
  if (filters.set) query = query.eq("set_name", filters.set);
  if (filters.condition) query = query.eq("condition", filters.condition);
  if (filters.minPriceCents !== undefined) query = query.gte("price_cents", filters.minPriceCents);
  if (filters.maxPriceCents !== undefined) query = query.lte("price_cents", filters.maxPriceCents);
  if (filters.inStock) query = query.gt("available", 0);

  const search = filters.q ? sanitiseSearch(filters.q) : "";
  if (search) {
    for (const term of search.split(" ").slice(0, 6)) {
      query = query.ilike("search_text", `%${term}%`);
    }
  }

  switch (filters.sort ?? "newest") {
    case "price-asc":
      query = query.order("price_cents", { ascending: true });
      break;
    case "price-desc":
      query = query.order("price_cents", { ascending: false });
      break;
    case "name":
      query = query.order("name", { ascending: true });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }
  // Stable tiebreak so paging never repeats or skips a row.
  query = query.order("id", { ascending: true });

  const from = (page - 1) * pageSize;
  const { data, count, error } = await query.range(from, from + pageSize - 1);
  if (error) throw new Error(`Could not load products: ${error.message}`);

  const total = count ?? 0;
  return {
    items: ((data ?? []) as unknown as ProductRow[]).map(mapProductRow),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const supabase = getPublicSupabase();
  if (!supabase) return sampleProducts.find((product) => product.slug === slug) ?? null;

  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("status", "active")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Could not load product: ${error.message}`);
  return data ? mapProductRow(data as unknown as ProductRow) : null;
}

export async function getFeaturedProducts(limit = 6): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const supabase = getPublicSupabase();
  if (!supabase) return sampleProducts.filter((product) => product.featured).slice(0, limit);

  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("status", "active")
    .eq("featured", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load featured products: ${error.message}`);
  return ((data ?? []) as unknown as ProductRow[]).map(mapProductRow);
}

export async function getNewArrivals(limit = 8): Promise<Product[]> {
  const page = await listProducts({ sort: "newest", pageSize: limit, inStock: true });
  return page.items;
}

/** Other listings from the same set (or category) for the product page. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const sameSet = product.setName
    ? (await listProducts({ set: product.setName, pageSize: limit + 1 })).items.filter((item) => item.id !== product.id)
    : [];
  if (sameSet.length >= limit) return sameSet.slice(0, limit);

  const sameCategory = (await listProducts({ category: product.category, pageSize: limit + 1 + sameSet.length })).items;
  const seen = new Set([product.id, ...sameSet.map((item) => item.id)]);
  return [...sameSet, ...sameCategory.filter((item) => !seen.has(item.id))].slice(0, limit);
}

/** Distinct set names with at least one active listing, A to Z. */
export async function listSets(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  const supabase = getPublicSupabase();
  const names = supabase
    ? await supabase
        .from("products")
        .select("set_name")
        .eq("status", "active")
        .not("set_name", "is", null)
        .limit(2000)
        .then(({ data, error }) => {
          if (error) throw new Error(`Could not load sets: ${error.message}`);
          return (data ?? []).map((row) => row.set_name as string);
        })
    : sampleProducts.map((product) => product.setName).filter((name): name is string => Boolean(name));

  return [...new Set(names)].sort((a, b) => a.localeCompare(b));
}

/** Slugs to prerender at build time. */
export async function listProductSlugs(limit = 200): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  const supabase = getPublicSupabase();
  if (!supabase) return sampleProducts.map((product) => product.slug);

  const { data, error } = await supabase
    .from("products")
    .select("slug")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load product slugs: ${error.message}`);
  return (data ?? []).map((row) => row.slug as string);
}

/**
 * Fresh, uncached lookup by ID. Use this (never the cached readers) when
 * money is involved: validating a cart and pricing a checkout.
 */
export async function getProductsByIdsFresh(ids: string[]): Promise<Product[]> {
  const unique = [...new Set(ids)].slice(0, 100);
  if (unique.length === 0) return [];

  const supabase = getPublicSupabase();
  if (!supabase) return sampleProducts.filter((product) => unique.includes(product.id));

  const { data, error } = await supabase.from("products").select(PRODUCT_COLUMNS).eq("status", "active").in("id", unique);
  if (error) throw new Error(`Could not load products: ${error.message}`);
  return ((data ?? []) as unknown as ProductRow[]).map(mapProductRow);
}
