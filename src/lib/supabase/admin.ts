import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv, serverFeatures } from "@/lib/env.server";

let client: SupabaseClient | null = null;

/**
 * Privileged Supabase client. It uses the secret key and BYPASSES row level
 * security, so only call it from trusted server code that has already
 * validated its input and authorised the caller: saving a form submission, and
 * admin pages and actions (after requireAdmin() / getAdminSession()).
 *
 * It is the ONLY database client on the site. The browser never talks to the
 * database, and row level security denies everything to every other key.
 *
 * Never import this from a Client Component ("server-only" enforces that) and
 * never return its raw rows to the browser without picking fields.
 */
export function getAdminSupabase(): SupabaseClient | null {
  if (!serverFeatures.supabaseAdmin) return null;
  client ??= createClient(publicEnv.supabaseUrl!, serverEnv.supabaseSecretKey!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-application-name": "pokecap-web-admin" } },
  });
  return client;
}
