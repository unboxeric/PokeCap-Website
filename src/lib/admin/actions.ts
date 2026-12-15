"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { getAdminSession, isAdminPreview } from "@/lib/auth/session";
import { formValues } from "@/lib/forms/form-data";
import { formError, formInvalid, formSuccess, tooManyRequestsMessage, type FormState } from "@/lib/forms/form-state";
import { validateForm } from "@/lib/forms/schemas";
import { todayIn } from "@/lib/schedule/dates";
import { SCHEDULE_TAG } from "@/lib/schedule/queries";
import { rateLimit } from "@/lib/security/rate-limit";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { EVENT_FIELDS, eventSchema } from "./event-schema";
import type { NoticeCode } from "./notices";
import { isLive } from "./schedule-groups";
import { SELL_RECORD_FIELDS, idSchema, messageStatusSchema, sellRecordSchema } from "./schemas";
import { MESSAGE_STATUS_INFO } from "./statuses";

/**
 * Everything the admin area can change.
 *
 * Each function here is a public HTTP endpoint: anybody can call it with
 * anything, whether or not they can see the page with the button. So each
 * one, in this order:
 *
 *   1. checks again that the caller is a signed-in admin (getAdminSession);
 *   2. rate limits by that admin's user id;
 *   3. validates every value with zod (ids are uuids, statuses come from a
 *      fixed list, text is trimmed and length-limited like the database);
 *   4. only then writes, with the privileged database client, naming each
 *      column, and never sends a database error back to the browser.
 *
 * Each returns a FormState. The ones that leave nothing to come back to
 * (adding an entry, deleting something) send the owner to the list with a
 * short confirmation instead.
 *
 * After every change to the schedule, updateTag(SCHEDULE_TAG) throws away the
 * cached public schedule, so /schedule and the home page show the change on
 * their very next visit.
 */

type DatabaseClient = NonNullable<ReturnType<typeof getAdminSupabase>>;

const NOT_ALLOWED = "You need to be signed in as an admin to do that. Sign in again and retry.";
const GONE = "That entry no longer exists. It may have been deleted in another tab.";

/** Steps 1 and 2. Returns the answer to send back, or null to carry on. */
async function refuse(): Promise<FormState | null> {
  const admin = await getAdminSession();
  if (!admin) return formError(NOT_ALLOWED, { code: "failed" });

  const limit = await rateLimit("admin", admin.userId);
  if (!limit.success) return formError(tooManyRequestsMessage(limit.retryAfter), { code: "rate_limited" });
  return null;
}

/** No database yet. In the local preview, say that the rows on screen are samples. */
function notConnected(values?: Record<string, string>): FormState {
  const message = isAdminPreview()
    ? "The database is not connected, so nothing was changed. This is the preview with sample data."
    : "The database is not connected yet, so nothing was changed. The Setup page lists what is missing.";
  return formError(message, { code: "not_connected", values });
}

function failed(values?: Record<string, string>): FormState {
  return formError("Something went wrong on our side and nothing was changed. Please try again in a moment.", {
    code: "failed",
    values,
  });
}

/** Only the Postgres error code and its short message: "details" can quote the row. */
function logFailure(what: string, error: { code?: string; message?: string }) {
  console.error(`[admin] ${what}: could not save`, { code: error.code, message: error.message });
}

function logUnreachable(what: string, error: unknown) {
  console.error(`[admin] ${what}: could not reach the database`, {
    name: error instanceof Error ? error.name : "unknown",
  });
}

type WriteResult<Row> = { status: "ok"; rows: Row[] } | { status: "gone" } | { status: "failed" };

/**
 * Runs one write that ends in `.select(...)`, and says whether a row was
 * touched. Never throws, so the caller is free to redirect afterwards.
 */
async function write<Row = { id: string }>(
  what: string,
  run: () => PromiseLike<{ data: unknown; error: { code?: string; message?: string } | null }>,
): Promise<WriteResult<Row>> {
  try {
    const { data, error } = await run();
    if (error) {
      logFailure(what, error);
      return { status: "failed" };
    }
    return Array.isArray(data) && data.length > 0 ? { status: "ok", rows: data as Row[] } : { status: "gone" };
  } catch (error) {
    logUnreachable(what, error);
    return { status: "failed" };
  }
}

function readId(formData: FormData): string | null {
  const parsed = idSchema.safeParse(formData.get("id"));
  return parsed.success ? parsed.data : null;
}

function listWithNotice(path: "/admin/schedule" | "/admin/sell-requests" | "/admin/messages", code: NoticeCode): never {
  redirect(`${path}?notice=${code}`);
}

/* ------------------------------ vending schedule ------------------------------ */

function today(): string {
  return todayIn(siteConfig.timeZone);
}

/**
 * Adds a schedule entry, or changes one when the form carries its id.
 * A new entry sends the owner back to the list; a change stays on the form.
 */
export async function saveEvent(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, EVENT_FIELDS);

  const refused = await refuse();
  if (refused) return { ...refused, values };

  // An empty id means "add". Anything else must be the id of an existing row.
  const rawId = formData.get("id");
  const isNew = rawId === null || rawId === "";
  const id = isNew ? null : readId(formData);
  if (!isNew && !id) return formError(GONE, { code: "failed", values });

  const parsed = validateForm(eventSchema, values);
  if (!parsed.success) return formInvalid(parsed.fieldErrors, values);
  const event = parsed.data;

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected(values);

  const row = {
    title: event.title,
    venue: event.venue,
    city: event.city,
    starts_on: event.starts_on,
    ends_on: event.ends_on,
    hours: event.hours,
    details: event.details,
    link: event.link,
    published: event.published,
  };

  const result = await write("schedule entry", () =>
    id
      ? supabase.from("vending_events").update(row).eq("id", id).select("id")
      : supabase.from("vending_events").insert(row).select("id"),
  );
  if (result.status === "gone") return formError(GONE, { code: "failed", values });
  if (result.status === "failed") return failed(values);

  updateTag(SCHEDULE_TAG);

  const live = isLive({ published: event.published, startsOn: event.starts_on, endsOn: event.ends_on }, today());
  if (!id) {
    if (live) listWithNotice("/admin/schedule", "event-created-live");
    listWithNotice("/admin/schedule", event.published ? "event-created-past" : "event-created-draft");
  }

  if (live) return formSuccess("Saved. It is live on the schedule page.");
  return formSuccess(
    event.published
      ? "Saved. Its date has already passed, so it is not shown on the schedule page."
      : "Saved as a draft. It is not on the website until you tick “Show on the website”.",
  );
}

/** The quick "Publish" / "Move to drafts" button on the schedule list. */
export async function setEventPublished(_previous: FormState, formData: FormData): Promise<FormState> {
  const refused = await refuse();
  if (refused) return refused;

  const id = readId(formData);
  const wanted = formData.get("published");
  if (!id || (wanted !== "true" && wanted !== "false")) return formError(GONE, { code: "failed" });
  const published = wanted === "true";

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected();

  const result = await write<{ id: string; starts_on: string; ends_on: string | null }>(
    "publishing a schedule entry",
    () => supabase.from("vending_events").update({ published }).eq("id", id).select("id, starts_on, ends_on"),
  );
  if (result.status === "gone") return formError(GONE, { code: "failed" });
  if (result.status === "failed") return failed();

  updateTag(SCHEDULE_TAG);

  if (!published) listWithNotice("/admin/schedule", "event-unpublished");
  const row = result.rows[0]!;
  const live = isLive({ published, startsOn: row.starts_on, endsOn: row.ends_on }, today());
  listWithNotice("/admin/schedule", live ? "event-published" : "event-published-past");
}

export async function deleteEvent(_previous: FormState, formData: FormData): Promise<FormState> {
  const refused = await refuse();
  if (refused) return refused;

  const id = readId(formData);
  if (!id) return formError(GONE, { code: "failed" });

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected();

  const result = await deleteRow(supabase, "vending_events", id, "deleting a schedule entry");
  if (result.status === "failed") return failed();

  // "gone" means somebody already deleted it, which is what was asked for.
  updateTag(SCHEDULE_TAG);
  listWithNotice("/admin/schedule", "event-deleted");
}

function deleteRow(
  supabase: DatabaseClient,
  table: "vending_events" | "sell_submissions" | "contact_messages",
  id: string,
  what: string,
): Promise<WriteResult<{ id: string }>> {
  return write(what, () => supabase.from(table).delete().eq("id", id).select("id"));
}

/* -------------------------------- sell requests ------------------------------- */

/** Saves the owner's own records on a sell request: its status, the offer and private notes. */
export async function updateSellRequest(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, SELL_RECORD_FIELDS);

  const refused = await refuse();
  if (refused) return { ...refused, values };

  const id = readId(formData);
  if (!id) return formError(GONE, { code: "failed", values });

  const parsed = validateForm(sellRecordSchema, values);
  if (!parsed.success) return formInvalid(parsed.fieldErrors, values);

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected(values);

  const result = await write("sell request", () =>
    supabase
      .from("sell_submissions")
      .update({
        status: parsed.data.status,
        offer_cents: parsed.data.offer,
        admin_notes: parsed.data.admin_notes,
      })
      .eq("id", id)
      .select("id"),
  );
  if (result.status === "gone") return formError(GONE, { code: "failed", values });
  if (result.status === "failed") return failed(values);

  // Nothing public is cached from this table; just redraw the page the owner is on.
  refresh();
  return formSuccess("Saved. Only you can see the offer and your notes.");
}

export async function deleteSellRequest(_previous: FormState, formData: FormData): Promise<FormState> {
  const refused = await refuse();
  if (refused) return refused;

  const id = readId(formData);
  if (!id) return formError(GONE, { code: "failed" });

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected();

  const result = await deleteRow(supabase, "sell_submissions", id, "deleting a sell request");
  if (result.status === "failed") return failed();
  listWithNotice("/admin/sell-requests", "sell-deleted");
}

/* ----------------------------------- messages --------------------------------- */

/** Marks a message as read, new again, or archived. */
export async function setMessageStatus(_previous: FormState, formData: FormData): Promise<FormState> {
  const refused = await refuse();
  if (refused) return refused;

  const id = readId(formData);
  const status = messageStatusSchema.safeParse(formData.get("status"));
  if (!id || !status.success) return formError(GONE, { code: "failed" });

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected();

  const result = await write("message status", () =>
    supabase.from("contact_messages").update({ status: status.data }).eq("id", id).select("id"),
  );
  if (result.status === "gone") return formError(GONE, { code: "failed" });
  if (result.status === "failed") return failed();

  refresh();
  return formSuccess(`Marked as ${MESSAGE_STATUS_INFO[status.data].label.toLowerCase()}.`);
}

export async function deleteMessage(_previous: FormState, formData: FormData): Promise<FormState> {
  const refused = await refuse();
  if (refused) return refused;

  const id = readId(formData);
  if (!id) return formError(GONE, { code: "failed" });

  const supabase = getAdminSupabase();
  if (!supabase) return notConnected();

  const result = await deleteRow(supabase, "contact_messages", id, "deleting a message");
  if (result.status === "failed") return failed();
  listWithNotice("/admin/messages", "message-deleted");
}
