import type { SupabaseClient } from "@supabase/supabase-js";
import { verifyWebhook, type WebhookEvent } from "@clerk/nextjs/webhooks";
import type { NextRequest } from "next/server";
import { isClerkUserId, isFreshEvent, profileSeedFromPayload } from "@/lib/account/clerk-user";
import { serverEnv } from "@/lib/env.server";
import { getAdminSupabase } from "@/lib/supabase/admin";

/**
 * Clerk webhook: keeps the profiles table in step with Clerk's user list.
 *
 * Clerk calls this address when someone signs up, changes their details or
 * deletes their account. The request is trusted only once its signature has
 * been checked against CLERK_WEBHOOK_SIGNING_SECRET, which needs the exact
 * bytes Clerk sent (so the request is handed to verifyWebhook untouched).
 *
 * Clerk can deliver the same event twice, or late, or out of order. Every
 * step below is safe to repeat, and a late delivery never re-creates a
 * profile (see FRESH_EVENT_WINDOW_MS in src/lib/account/clerk-user.ts).
 *
 * Status codes matter: 2xx tells Clerk "done", anything else makes it try
 * again later. Nothing from the payload is ever logged: it is personal data.
 */

const reply = (body: string, status: number) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

export async function POST(request: NextRequest): Promise<Response> {
  const signingSecret = serverEnv.clerkWebhookSecret;
  const admin = getAdminSupabase();
  if (!signingSecret || !admin) return reply("Accounts are not configured", 503);

  let event: WebhookEvent;
  try {
    event = await verifyWebhook(request, { signingSecret });
  } catch {
    return reply("Invalid signature", 400);
  }

  try {
    await handle(admin, event);
    return reply("ok", 200);
  } catch (error) {
    // Event type and our own short error text only. Never the payload.
    console.error("[clerk webhook] processing failed", {
      type: event.type,
      message: error instanceof Error ? error.message : "unknown error",
    });
    return reply("Processing failed", 500);
  }
}

/** Applies one event. Throws to make Clerk retry. */
async function handle(admin: SupabaseClient, event: WebhookEvent): Promise<void> {
  switch (event.type) {
    case "user.created":
    case "user.updated":
      return saveProfile(admin, event.data, isFreshEvent(event.timestamp, Date.now()));
    case "user.deleted":
      return forgetUser(admin, event.data.id);
    default:
      // Events we did not ask for are acknowledged and ignored.
      return;
  }
}

/** A database step that failed. Only the code and short message: "details" can quote the row. */
function check(step: string, error: { code?: string; message?: string } | null) {
  if (error) throw new Error(`${step}: ${error.code ?? "error"} ${error.message ?? ""}`.trim());
}

/**
 * Creates or refreshes a profile row.
 *
 * The email address always follows Clerk. The display name is only filled in
 * while it is empty: after that it belongs to the customer, who can change it
 * in their account settings, and a later sync must not overwrite their choice.
 */
async function saveProfile(
  admin: SupabaseClient,
  user: Parameters<typeof profileSeedFromPayload>[0],
  fresh: boolean,
): Promise<void> {
  const seed = profileSeedFromPayload(user);
  if (!seed) return; // not an ID we would ever store: acknowledge and move on

  if (fresh) {
    const { error } = await admin
      .from("profiles")
      .upsert({ clerk_user_id: seed.clerkUserId, email: seed.email }, { onConflict: "clerk_user_id" });
    check("profile upsert", error);
  } else {
    // A retried delivery, possibly hours old. Update the row if it is still
    // there, but never insert: if the customer has deleted their account since,
    // a late event must not bring their details back.
    const { error } = await admin.from("profiles").update({ email: seed.email }).eq("clerk_user_id", seed.clerkUserId);
    check("profile update", error);
  }

  if (seed.displayName) {
    const { error } = await admin
      .from("profiles")
      .update({ display_name: seed.displayName })
      .eq("clerk_user_id", seed.clerkUserId)
      .is("display_name", null);
    check("profile name", error);
  }
}

/**
 * Removes what belongs to a deleted account: the profile and the wishlist.
 *
 * Orders, sell requests and messages are business records and are kept, but
 * they are unlinked from the deleted account by clearing its user ID.
 */
async function forgetUser(admin: SupabaseClient, userId: string | undefined): Promise<void> {
  if (!isClerkUserId(userId)) return;

  const wishlist = await admin.from("wishlist_items").delete().eq("clerk_user_id", userId);
  check("wishlist delete", wishlist.error);

  const profile = await admin.from("profiles").delete().eq("clerk_user_id", userId);
  check("profile delete", profile.error);

  for (const table of ["orders", "sell_submissions", "contact_messages"] as const) {
    const { error } = await admin.from(table).update({ clerk_user_id: null }).eq("clerk_user_id", userId);
    check(`${table} unlink`, error);
  }
}
