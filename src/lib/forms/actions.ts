"use server";

import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/auth/session";
import { rateLimit, type RateLimitBucket } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { formValues, isHoneypotFilled } from "./form-data";
import { formError, formInvalid, formSuccess, tooManyRequestsMessage, type FormState } from "./form-state";
import {
  CONTACT_FIELDS,
  NEWSLETTER_FIELDS,
  SELL_FIELDS,
  contactSchema,
  newsletterSchema,
  sellSchema,
  validateForm,
} from "./schemas";

/**
 * Server actions behind the three public forms: contact, sell-to-us and the
 * newsletter box. Each one is a public HTTP endpoint that anybody can call
 * with anything, so each one, in this order:
 *
 *   1. rate limits by client address;
 *   2. checks the honeypot, and quietly drops what bots send;
 *   3. validates and cleans every field with zod (./schemas.ts);
 *   4. only then writes, with the privileged database client, naming each
 *      column and never sending database errors back to the visitor.
 *
 * A failed submit returns the values that were sent, so the form is not wiped.
 */

const email = siteConfig.contact.email;

const CONTACT_SUCCESS = `Thanks, your message is with us. We reply ${siteConfig.contact.responseTime}.`;
const SELL_SUCCESS = "Thanks, we have your request. We will look through what you have told us and reply by email.";
const NEWSLETTER_SUCCESS = "You are on the list. Thanks for signing up.";

/** Rate limit, then honeypot. Returns the answer to send back, or null to carry on. */
async function screen(
  bucket: RateLimitBucket,
  formData: FormData,
  values: Record<string, string>,
  pretendSuccess: string,
): Promise<FormState | null> {
  const limit = await rateLimit(bucket, await getClientIp());
  if (!limit.success) {
    return formError(tooManyRequestsMessage(limit.retryAfter), { code: "rate_limited", values });
  }
  // A filled honeypot means a script, not a person. Answer exactly as a real
  // success would, so the script learns nothing, and store nothing.
  if (isHoneypotFilled(formData)) return formSuccess(pretendSuccess);
  return null;
}

/** Demo mode: no database yet. Say so plainly and offer the email address instead. */
function notConnected(what: string, values: Record<string, string>): FormState {
  return formError(`This form is not connected yet, so ${what}. Please email us at ${email} instead.`, {
    code: "not_connected",
    values,
  });
}

function failed(what: string, values: Record<string, string>): FormState {
  return formError(
    `Something went wrong on our side and ${what}. Please try again in a moment, or email us at ${email}.`,
    { code: "failed", values },
  );
}

/**
 * Logs a failed write for the site owner. Only the Postgres error code and
 * its short message: the "details" of a database error can quote the row,
 * which would put the visitor's message and address into the logs.
 */
function logWriteFailure(form: string, error: { code?: string; message?: string }) {
  console.error(`[forms] ${form}: could not save`, { code: error.code, message: error.message });
}

/** The signed-in customer's ID, if there is one. A sign-in hiccup must never block a public form. */
async function currentUserId(): Promise<string | null> {
  try {
    return (await getSession()).userId;
  } catch {
    return null;
  }
}

export async function submitContact(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, CONTACT_FIELDS);

  const screened = await screen("form", formData, values, CONTACT_SUCCESS);
  if (screened) return screened;

  const parsed = validateForm(contactSchema, values);
  if (!parsed.success) return formInvalid(parsed.fieldErrors, values);

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected("your message was not sent", values);

  const { error } = await supabase.from("contact_messages").insert({
    clerk_user_id: await currentUserId(),
    name: parsed.data.name,
    email: parsed.data.email,
    topic: parsed.data.topic,
    order_number: parsed.data.order_number,
    message: parsed.data.message,
  });
  if (error) {
    logWriteFailure("contact", error);
    return failed("your message was not sent", values);
  }

  return formSuccess(CONTACT_SUCCESS);
}

export async function submitSellRequest(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, SELL_FIELDS);

  const screened = await screen("form", formData, values, SELL_SUCCESS);
  if (screened) return screened;

  const parsed = validateForm(sellSchema, values);
  if (!parsed.success) return formInvalid(parsed.fieldErrors, values);

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected("your request was not sent", values);

  const { error } = await supabase.from("sell_submissions").insert({
    clerk_user_id: await currentUserId(),
    name: parsed.data.name,
    email: parsed.data.email,
    collection_type: parsed.data.collection_type,
    estimated_count: parsed.data.estimated_count,
    description: parsed.data.description,
    photo_links: parsed.data.photo_link,
    preferred_payout: parsed.data.preferred_payout,
  });
  if (error) {
    logWriteFailure("sell", error);
    return failed("your request was not sent", values);
  }

  return formSuccess(SELL_SUCCESS);
}

/** Postgres "unique_violation": the address is already in the table. */
const UNIQUE_VIOLATION = "23505";

export async function subscribeToNewsletter(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, NEWSLETTER_FIELDS);

  const screened = await screen("newsletter", formData, values, NEWSLETTER_SUCCESS);
  if (screened) return screened;

  const parsed = validateForm(newsletterSchema, values);
  if (!parsed.success) return formInvalid(parsed.fieldErrors, values);

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected("you were not signed up", values);

  const { error } = await supabase
    .from("newsletter_subscribers")
    .insert({ email: parsed.data.email, source: parsed.data.source });

  if (error?.code === UNIQUE_VIOLATION) {
    // Already on the list. If they had unsubscribed, asking again signs them
    // back up. Either way the answer below is the same as for a new address,
    // so this form cannot be used to find out who is subscribed.
    const { error: resubscribeError } = await supabase
      .from("newsletter_subscribers")
      .update({ unsubscribed_at: null })
      .eq("email", parsed.data.email)
      .not("unsubscribed_at", "is", null);
    if (resubscribeError) {
      logWriteFailure("newsletter (resubscribe)", resubscribeError);
      return failed("you were not signed up", values);
    }
  } else if (error) {
    logWriteFailure("newsletter", error);
    return failed("you were not signed up", values);
  }

  return formSuccess(NEWSLETTER_SUCCESS);
}
