import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import type { SignedInSession } from "@/lib/auth/session";
import { serverFeatures } from "@/lib/env.server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { getUserSupabase } from "@/lib/supabase/user";
import { profileSeedFromUser } from "./clerk-user";

/**
 * Makes sure the signed-in customer has a row in the profiles table.
 *
 * Normally the Clerk webhook creates that row the moment someone signs up.
 * This is the safety net for when the webhook has not arrived yet (or was not
 * set up when the customer joined): the account area calls it on the way in.
 *
 * Customers are not allowed to insert their own profile row, so the insert
 * uses the privileged database client. That is safe here because:
 *   - it only happens when the row is missing;
 *   - the row's key is the user ID from the verified session, never anything
 *     the browser sent;
 *   - the email and name come straight from Clerk, and the insert never
 *     overwrites a row that already exists.
 *
 * It never throws: a hiccup here must not lock a customer out of their account.
 */
export async function ensureProfile(session: SignedInSession): Promise<void> {
  if (!serverFeatures.clerk) return;
  const asCustomer = getUserSupabase(session);
  const admin = getAdminSupabase();
  if (!asCustomer || !admin) return;

  try {
    const { data: existing, error: lookupError } = await asCustomer
      .from("profiles")
      .select("clerk_user_id")
      .eq("clerk_user_id", session.userId)
      .maybeSingle();
    // If we cannot tell whether the row exists, do nothing rather than guess.
    if (lookupError) return report("look up", lookupError);
    if (existing) return;

    // One request to Clerk, and only for a customer without a profile yet.
    const user = await currentUser();
    if (!user || user.id !== session.userId) return;
    const seed = profileSeedFromUser(user);
    if (!seed) return;

    const { error: insertError } = await admin
      .from("profiles")
      .upsert(
        { clerk_user_id: seed.clerkUserId, email: seed.email, display_name: seed.displayName },
        // If the webhook created the row in the meantime, leave it exactly as it is.
        { onConflict: "clerk_user_id", ignoreDuplicates: true },
      );
    if (insertError) report("create", insertError);
  } catch (error) {
    report("create", { message: error instanceof Error ? error.message : "unknown error" });
  }
}

/** Error code and short message only: a database error's details can quote the row. */
function report(step: string, error: { code?: string; message?: string }) {
  console.error(`[account] could not ${step} the customer profile`, { code: error.code, message: error.message });
}
