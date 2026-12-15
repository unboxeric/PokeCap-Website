import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SignedInSession } from "@/lib/auth/session";
import { PRODUCT_COLUMNS, mapProductRow, type ProductRow } from "@/lib/catalog/mappers";
import type { Product } from "@/lib/catalog/types";
import { features } from "@/lib/env";
import { getUserSupabase } from "@/lib/supabase/user";
import {
  ORDER_COLUMNS,
  ORDER_SUMMARY_COLUMNS,
  PROFILE_COLUMNS,
  SELL_REQUEST_COLUMNS,
  mapOrderRow,
  mapOrderSummaryRow,
  mapProfileRow,
  mapSellRequestRow,
  type OrderRow,
  type OrderSummaryRow,
  type ProfileRow,
  type SellRequestRow,
} from "./mappers";
import { isUuid } from "./schema";
import type { Order, OrderSummary, Profile, SellRequest } from "./types";

/**
 * Everything the account area reads about a customer.
 *
 * Two locks protect each query, on purpose:
 *   1. it runs through getUserSupabase(session), so the database itself only
 *      hands back rows that belong to the signed-in customer (row level
 *      security, keyed on their Clerk session token);
 *   2. it ALSO filters by the session's user ID, so a mistake in a database
 *      policy could still not show one customer another customer's data.
 *
 * These read the request (the session), so call them inside <Suspense> and
 * never inside a "use cache" function.
 */

/** False in demo mode, when there is no database to read from. Pages check this first. */
export const accountDataAvailable = features.supabase;

function clientFor(session: SignedInSession): SupabaseClient {
  const client = getUserSupabase(session);
  if (!client) throw new Error("The database is not connected.");
  return client;
}

/**
 * Logs a failed read for the site owner (error code and short message only,
 * never rows) and throws, which shows the account area's "could not load"
 * message instead of a half-empty page.
 */
function fail(what: string, error: { code?: string; message?: string }): never {
  console.error(`[account] could not load ${what}`, { code: error.code, message: error.message });
  throw new Error(`Could not load ${what}.`);
}

export async function getProfile(session: SignedInSession): Promise<Profile | null> {
  const { data, error } = await clientFor(session)
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("clerk_user_id", session.userId)
    .maybeSingle();
  if (error) fail("your profile", error);
  return data ? mapProfileRow(data as unknown as ProfileRow) : null;
}

/**
 * The customer's orders, newest first. Only orders that were paid for are
 * listed: a checkout that was started and abandoned is not an order.
 */
export async function listOrders(session: SignedInSession, limit = 50): Promise<OrderSummary[]> {
  const { data, error } = await clientFor(session)
    .from("orders")
    .select(ORDER_SUMMARY_COLUMNS)
    .eq("clerk_user_id", session.userId)
    .not("paid_at", "is", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) fail("your orders", error);
  return ((data ?? []) as unknown as OrderSummaryRow[]).map(mapOrderSummaryRow);
}

/**
 * One order with its items, or null when there is no such order FOR THIS
 * CUSTOMER. Somebody else's order ID gives exactly the same answer as an ID
 * that does not exist, so the page can answer "not found" to both.
 */
export async function getOrder(session: SignedInSession, orderId: string): Promise<Order | null> {
  // Anything that is not a UUID never reaches the database.
  if (!isUuid(orderId)) return null;

  const { data, error } = await clientFor(session)
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("id", orderId)
    .eq("clerk_user_id", session.userId)
    .not("paid_at", "is", null)
    .maybeSingle();
  if (error) fail("this order", error);
  return data ? mapOrderRow(data as unknown as OrderRow) : null;
}

/**
 * The listings the customer has saved, most recently saved first. A saved
 * listing that has since been taken out of the shop is left out (the database
 * only shows active products to customers).
 */
export async function listWishlist(session: SignedInSession, limit = 200): Promise<Product[]> {
  const { data, error } = await clientFor(session)
    .from("wishlist_items")
    .select(`product_id, created_at, products(${PRODUCT_COLUMNS})`)
    .eq("clerk_user_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) fail("your wishlist", error);

  const rows = (data ?? []) as unknown as { products: ProductRow | ProductRow[] | null }[];
  return rows
    .map((row) => (Array.isArray(row.products) ? row.products[0] : row.products))
    .filter((product): product is ProductRow => Boolean(product))
    .map(mapProductRow);
}

/** Whether one listing is on the customer's wishlist. */
export async function isInWishlist(session: SignedInSession, productId: string): Promise<boolean> {
  if (!isUuid(productId)) return false;
  const { data, error } = await clientFor(session)
    .from("wishlist_items")
    .select("product_id")
    .eq("clerk_user_id", session.userId)
    .eq("product_id", productId)
    .maybeSingle();
  if (error) fail("your wishlist", error);
  return Boolean(data);
}

/** The "sell us your cards" requests the customer sent while signed in, newest first. */
export async function listSellRequests(session: SignedInSession, limit = 50): Promise<SellRequest[]> {
  const { data, error } = await clientFor(session)
    .from("sell_submissions")
    .select(SELL_REQUEST_COLUMNS)
    .eq("clerk_user_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) fail("your sell requests", error);
  return ((data ?? []) as unknown as SellRequestRow[]).map(mapSellRequestRow);
}
