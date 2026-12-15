"use server";

import { revalidatePath } from "next/cache";
import { getUserSession } from "@/lib/auth/session";
import { formValues } from "@/lib/forms/form-data";
import {
  fieldErrorsFrom,
  formError,
  formInvalid,
  formSuccess,
  tooManyRequestsMessage,
  type FormState,
} from "@/lib/forms/form-state";
import { rateLimit } from "@/lib/security/rate-limit";
import { getUserSupabase } from "@/lib/supabase/user";
import { ensureProfile } from "./profile";
import { SETTINGS_FIELDS, settingsSchema, wishlistInputSchema } from "./schema";

/**
 * Server actions for the account area: the wishlist heart and the settings
 * form. Each one is a public HTTP endpoint that anybody can call with
 * anything, so each one, on every call:
 *
 *   1. works out who is signed in (and stops if nobody is);
 *   2. validates what was sent with zod;
 *   3. rate limits by the customer's ID;
 *   4. only then writes, AS THE CUSTOMER (getUserSupabase), so the database's
 *      row level security has the last word, and with the customer's ID in
 *      the query as well.
 *
 * Database error text is logged for the owner and never sent to the browser.
 */

/** Postgres error codes we answer differently. */
const UNIQUE_VIOLATION = "23505"; // the row is already there
const FOREIGN_KEY_VIOLATION = "23503"; // the listing does not exist

function logFailure(what: string, error: { code?: string; message?: string }) {
  console.error(`[account] ${what} failed`, { code: error.code, message: error.message });
}

/** Account pages show fresh data on the next visit, and straight away if one is open. */
function refreshAccountPages() {
  revalidatePath("/account", "layout");
}

/* -------------------------------- wishlist -------------------------------- */

export type WishlistFailure = "signed_out" | "invalid" | "rate_limited" | "not_connected" | "failed";

export type WishlistResult =
  | { ok: true; saved: boolean }
  | { ok: false; code: WishlistFailure; message: string };

const wishlistFailure = (code: WishlistFailure, message: string): WishlistResult => ({ ok: false, code, message });

/**
 * Saves a listing to the signed-in customer's wishlist, or takes it off.
 *
 * @param productId the listing
 * @param save      true to save, false to remove. Left out, the current state
 *                  is flipped. The buttons always say which they want, so a
 *                  double click or a retry can never undo itself.
 */
export async function toggleWishlist(productId: string, save?: boolean): Promise<WishlistResult> {
  const session = await getUserSession();
  if (!session) return wishlistFailure("signed_out", "Please sign in to use your wishlist.");

  const parsed = wishlistInputSchema.safeParse({ productId, save });
  if (!parsed.success) return wishlistFailure("invalid", "We could not find that listing.");

  const limit = await rateLimit("wishlist", session.userId);
  if (!limit.success) return wishlistFailure("rate_limited", tooManyRequestsMessage(limit.retryAfter));

  const supabase = getUserSupabase(session);
  if (!supabase) {
    return wishlistFailure("not_connected", "Wishlists are not connected yet, so this was not saved.");
  }

  const id = parsed.data.productId;
  let wanted = parsed.data.save;

  if (wanted === undefined) {
    const { data: existing, error } = await supabase
      .from("wishlist_items")
      .select("product_id")
      .eq("clerk_user_id", session.userId)
      .eq("product_id", id)
      .maybeSingle();
    if (error) {
      logFailure("wishlist lookup", error);
      return wishlistFailure("failed", "Something went wrong on our side. Please try again in a moment.");
    }
    wanted = !existing;
  }

  if (wanted) {
    const { error } = await supabase.from("wishlist_items").insert({ clerk_user_id: session.userId, product_id: id });
    // Already saved (a second tab, or a double click): that is the outcome that was asked for.
    if (error && error.code !== UNIQUE_VIOLATION) {
      if (error.code === FOREIGN_KEY_VIOLATION) {
        return wishlistFailure("invalid", "That listing is no longer in the shop.");
      }
      logFailure("wishlist save", error);
      return wishlistFailure("failed", "Something went wrong on our side and this was not saved. Please try again.");
    }
  } else {
    const { error } = await supabase
      .from("wishlist_items")
      .delete()
      .eq("clerk_user_id", session.userId)
      .eq("product_id", id);
    if (error) {
      logFailure("wishlist remove", error);
      return wishlistFailure("failed", "Something went wrong on our side and this was not removed. Please try again.");
    }
  }

  refreshAccountPages();
  return { ok: true, saved: wanted };
}

/* -------------------------------- settings -------------------------------- */

const SETTINGS_SAVED = "Your settings are saved.";
const SETTINGS_FAILED = "Something went wrong on our side and your settings were not saved. Please try again in a moment.";

/** Saves the two things a customer may change about their profile: display name and the news opt-in. */
export async function updateAccountSettings(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, SETTINGS_FIELDS);

  const session = await getUserSession();
  if (!session) {
    return formError("You have been signed out. Sign in again to change your settings.", { code: "failed", values });
  }

  const parsed = settingsSchema.safeParse(values);
  if (!parsed.success) return formInvalid(fieldErrorsFrom(parsed.error), values);

  // Its own counter per customer, separate from the public forms (which count by address).
  const limit = await rateLimit("form", `settings:${session.userId}`);
  if (!limit.success) {
    return formError(tooManyRequestsMessage(limit.retryAfter), { code: "rate_limited", values });
  }

  const supabase = getUserSupabase(session);
  if (!supabase) {
    return formError("The database is not connected yet, so your settings were not saved.", {
      code: "not_connected",
      values,
    });
  }

  // Only these two columns are named, and they are the only two the database lets a customer change.
  const save = () =>
    supabase
      .from("profiles")
      .update({ display_name: parsed.data.display_name, marketing_opt_in: parsed.data.marketing_opt_in })
      .eq("clerk_user_id", session.userId)
      .select("clerk_user_id");

  let { data, error } = await save();
  if (!error && (data ?? []).length === 0) {
    // No profile row yet (the sign-up webhook has not arrived): create it, then save once more.
    await ensureProfile(session);
    ({ data, error } = await save());
  }
  if (error || (data ?? []).length === 0) {
    logFailure("settings save", error ?? { message: "no profile row" });
    return formError(SETTINGS_FAILED, { code: "failed", values });
  }

  refreshAccountPages();
  return formSuccess(SETTINGS_SAVED);
}
