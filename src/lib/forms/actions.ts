"use server";

import { siteConfig } from "@/config/site";
import { rateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { notifyOwner } from "@/lib/notify/send";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { formValues, isHoneypotFilled } from "./form-data";
import { formError, formInvalid, formSuccess, tooManyRequestsMessage, type FormState } from "./form-state";
import { CONTACT_FIELDS, SELL_FIELDS, contactSchema, sellSchema, validateForm } from "./schemas";

/**
 * Server actions behind the two public forms: contact, and sell us your cards.
 * Visitors never sign in, so nothing here looks at who is asking. Each action
 * is a public HTTP endpoint that anybody can call with anything, so each one,
 * in this order:
 *
 *   1. rate limits by client address;
 *   2. checks the honeypot, and quietly drops what bots send;
 *   3. validates and cleans every field with zod (./schemas.ts);
 *   4. only then writes, with the privileged database client, naming each
 *      column and never sending database errors back to the visitor;
 *   5. once saved, asks for a short email to the owner (src/lib/notify),
 *      which goes out after the visitor has their answer and can never
 *      turn a saved submission into an error.
 *
 * A failed submit returns the values that were sent, so the form is not wiped.
 */

const email = siteConfig.contact.email;

const CONTACT_SUCCESS = `Thanks, your message is with us. We reply ${siteConfig.contact.responseTime}.`;
const SELL_SUCCESS = "Thanks, we have your request. We will look through what you have told us and reply by email.";

/** Rate limit, then honeypot. Returns the answer to send back, or null to carry on. */
async function screen(
  formData: FormData,
  values: Record<string, string>,
  pretendSuccess: string,
): Promise<FormState | null> {
  const limit = await rateLimit("form", await getClientIp());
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

/** The id of the row just saved, if the database sent one back. */
function savedId(data: unknown): string | null {
  const row = Array.isArray(data) ? data[0] : data;
  const id = row && typeof row === "object" ? (row as { id?: unknown }).id : null;
  return typeof id === "string" ? id : null;
}

/** The same, for the rare case where the database could not be reached at all. */
function logUnreachable(form: string, error: unknown) {
  console.error(`[forms] ${form}: could not reach the database`, {
    name: error instanceof Error ? error.name : "unknown",
  });
}

export async function submitContact(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, CONTACT_FIELDS);

  const screened = await screen(formData, values, CONTACT_SUCCESS);
  if (screened) return screened;

  const parsed = validateForm(contactSchema, values);
  if (!parsed.success) return formInvalid(parsed.fieldErrors, values);

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected("your message was not sent", values);

  try {
    const { data, error } = await supabase
      .from("contact_messages")
      .insert({
        name: parsed.data.name,
        email: parsed.data.email,
        topic: parsed.data.topic,
        message: parsed.data.message,
      })
      // Only the new id, for the link in the owner's email.
      .select("id");
    if (error) {
      logWriteFailure("contact", error);
      return failed("your message was not sent", values);
    }
    notifyOwner({ form: "contact", id: savedId(data), name: parsed.data.name, email: parsed.data.email });
  } catch (error) {
    logUnreachable("contact", error);
    return failed("your message was not sent", values);
  }

  return formSuccess(CONTACT_SUCCESS);
}

export async function submitSellRequest(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, SELL_FIELDS);

  const screened = await screen(formData, values, SELL_SUCCESS);
  if (screened) return screened;

  const parsed = validateForm(sellSchema, values);
  if (!parsed.success) return formInvalid(parsed.fieldErrors, values);

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected("your request was not sent", values);

  try {
    const { data, error } = await supabase
      .from("sell_submissions")
      .insert({
        name: parsed.data.name,
        email: parsed.data.email,
        collection_type: parsed.data.collection_type,
        estimated_count: parsed.data.estimated_count,
        description: parsed.data.description,
        // One https link or null. The column is called photo_links.
        photo_links: parsed.data.photo_link,
        preferred_payout: parsed.data.preferred_payout,
      })
      // Only the new id, for the link in the owner's email.
      .select("id");
    if (error) {
      logWriteFailure("sell", error);
      return failed("your request was not sent", values);
    }
    notifyOwner({ form: "sell", id: savedId(data), name: parsed.data.name, email: parsed.data.email });
  } catch (error) {
    logUnreachable("sell", error);
    return failed("your request was not sent", values);
  }

  return formSuccess(SELL_SUCCESS);
}
