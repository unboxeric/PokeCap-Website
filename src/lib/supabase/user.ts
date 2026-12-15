import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { features, publicEnv } from "@/lib/env";
import type { SignedInSession } from "@/lib/auth/session";

/**
 * Supabase client that acts AS the signed-in customer.
 *
 * It sends the customer's Clerk session token with every request, so Postgres
 * row level security decides what they can see: their own orders, wishlist
 * and profile, and nothing else. Use this (not the admin client) for anything
 * in the account area, so a bug in our code cannot leak another customer's data.
 *
 * Requires the one-time Clerk ↔ Supabase third-party auth setup (see README).
 */
export function getUserSupabase(session: SignedInSession): SupabaseClient | null {
  if (!features.supabase) return null;
  return createClient(publicEnv.supabaseUrl!, publicEnv.supabasePublishableKey!, {
    accessToken: () => session.getToken(),
    global: { headers: { "x-application-name": "pokecap-web-user" } },
  });
}
