import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicEnv, features } from "@/lib/env";

let client: SupabaseClient | null = null;

/**
 * Anonymous, read-only Supabase client for public catalogue data.
 * It uses the publishable key, so row level security decides what it can see
 * (only products with status "active"). It never carries a user session and
 * is safe to call inside cached functions.
 */
export function getPublicSupabase(): SupabaseClient | null {
  if (!features.supabase) return null;
  client ??= createClient(publicEnv.supabaseUrl!, publicEnv.supabasePublishableKey!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-application-name": "pokecap-web" } },
  });
  return client;
}
