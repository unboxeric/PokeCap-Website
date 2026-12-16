"use server";

import { refresh } from "next/cache";
import { siteConfig } from "@/config/site";
import { getAdminSession, isAdminPreview } from "@/lib/auth/session";
import { formError, formSuccess, tooManyRequestsMessage, type FormState } from "@/lib/forms/form-state";
import { rateLimit } from "@/lib/security/rate-limit";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { SUBMISSION_TABLES, type TableInfo } from "./submission-tables";
import { PURGE_CONFIRMATION, retentionCutoff, retentionPeriodFrom } from "./retention";

/**
 * Clearing out submissions that are past the retention period (/admin/data).
 *
 * A public HTTP endpoint like every server action, so, in this order:
 *   1. it checks the caller is a signed-in admin, and rate limits them;
 *   2. it checks the form carried the confirmation the hold button sends;
 *   3. it works out the cutoff ON THE SERVER from src/config/site.ts. Nothing
 *      the browser sends decides what is deleted: there is no id, no date and
 *      no table name in the request, only a date filter built here.
 * It reports how many of each were deleted, and never a database error.
 */

const NOT_ALLOWED = "You need to be signed in as an admin to do that. Sign in again and retry.";

type Outcome = { ok: true; deleted: number } | { ok: false };

async function deleteOlder(
  supabase: NonNullable<ReturnType<typeof getAdminSupabase>>,
  { table, lastContactColumns }: TableInfo,
  cutoff: string,
): Promise<Outcome> {
  try {
    // Every "last contact" date must be before the cutoff, which is the same as the later one being before it.
    let query = supabase.from(table).delete({ count: "exact" });
    for (const column of lastContactColumns) query = query.lt(column, cutoff);
    const { count, error } = await query;
    if (error) {
      console.error(`[admin] deleting old ${table}: failed`, { code: error.code, message: error.message });
      return { ok: false };
    }
    return { ok: true, deleted: count ?? 0 };
  } catch (error) {
    console.error(`[admin] deleting old ${table}: could not reach the database`, {
      name: error instanceof Error ? error.name : "unknown",
    });
    return { ok: false };
  }
}

const NOUNS: Record<TableInfo["table"], [string, string]> = {
  sell_submissions: ["sell request", "sell requests"],
  contact_messages: ["message", "messages"],
};

function counted(table: TableInfo["table"], count: number): string {
  const [one, many] = NOUNS[table];
  return `${count} ${count === 1 ? one : many}`;
}

export async function deleteSubmissionsPastRetention(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdminSession();
  if (!admin) return formError(NOT_ALLOWED, { code: "failed" });

  const limit = await rateLimit("admin", admin.userId);
  if (!limit.success) return formError(tooManyRequestsMessage(limit.retryAfter), { code: "rate_limited" });

  if (formData.get("confirm") !== PURGE_CONFIRMATION) {
    return formError("Nothing was deleted: the request was not confirmed. Hold the button to confirm.", {
      code: "failed",
    });
  }

  const period = retentionPeriodFrom(siteConfig.legal.submissionRetention);
  if (!period) {
    return formError(
      "Nothing was deleted: no keeping period is set in src/config/site.ts (legal.submissionRetention).",
      { code: "failed" },
    );
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return formError(
      isAdminPreview()
        ? "The database is not connected, so nothing was deleted. This is the preview with sample data."
        : "The database is not connected yet, so nothing was deleted. The Setup page lists what is missing.",
      { code: "not_connected" },
    );
  }

  const cutoff = retentionCutoff(new Date(), period.months).toISOString();
  const outcomes = await Promise.all(
    SUBMISSION_TABLES.map(async (info) => ({ info, outcome: await deleteOlder(supabase, info, cutoff) })),
  );

  refresh();

  const done = outcomes.flatMap(({ info, outcome }) => (outcome.ok ? [counted(info.table, outcome.deleted)] : []));
  const failedTables = outcomes.filter(({ outcome }) => !outcome.ok).map(({ info }) => NOUNS[info.table][1]);
  const deletedAny = outcomes.some(({ outcome }) => outcome.ok && outcome.deleted > 0);

  if (failedTables.length > 0) {
    const doneText = done.length > 0 ? `Deleted ${done.join(" and ")}, but the ` : "The ";
    return formError(
      `${doneText}${failedTables.join(" and ")} could not be deleted. Nothing else was changed; please try again in a moment.`,
      { code: "failed" },
    );
  }
  if (!deletedAny) return formSuccess(`Nothing was older than ${period.label}, so nothing was deleted.`);
  return formSuccess(`Deleted ${done.join(" and ")} older than ${period.label}.`);
}
