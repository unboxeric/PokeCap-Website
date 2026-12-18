import { z } from "zod";
import { dollarsToCents } from "./money";
import { MESSAGE_STATUSES, SUBMISSION_STATUSES } from "./statuses";
import { HIDDEN_TEXT_MESSAGE, cleanText, hasHiddenInText } from "./text";

/**
 * Validation for the smaller admin actions: which row, which status, the
 * owner's offer amount and private notes. No "server-only" import, so it can
 * be unit tested.
 *
 * Limits mirror the database: admin_notes is at most 4000 characters
 * (supabase/migrations/20261215000200_forms_only.sql) and the statuses are
 * the values of the submission_status and message_status enums.
 */

export const ADMIN_LIMITS = { notes: 4000 } as const;

/** Row ids are uuids made by the database. Anything else is not a row. */
export const idSchema = z.uuid("That entry could not be found.");

export function isRowId(value: unknown): value is string {
  return idSchema.safeParse(value).success;
}

const offerField = z
  .string()
  .optional()
  .transform((value, context) => {
    const result = dollarsToCents(value ?? "");
    if (!result.ok) {
      context.issues.push({ code: "custom", message: result.message, input: value });
      return z.NEVER;
    }
    return result.cents;
  });

const notesField = z
  .string()
  .optional()
  .transform((value) => cleanText(value ?? ""))
  .pipe(
    z
      .string()
      .max(ADMIN_LIMITS.notes, `Notes must be ${ADMIN_LIMITS.notes.toLocaleString("en-US")} characters or fewer.`)
      .refine((value) => !hasHiddenInText(value), HIDDEN_TEXT_MESSAGE),
  )
  .transform((value) => (value === "" ? null : value));

/** Input names of the "your records" form on a sell request. */
export const SELL_RECORD_FIELDS = ["status", "offer", "admin_notes"] as const;

export const sellRecordSchema = z.object({
  status: z.enum(SUBMISSION_STATUSES, { error: "Choose a status from the list." }),
  offer: offerField,
  admin_notes: notesField,
});

export const messageStatusSchema = z.enum(MESSAGE_STATUSES, { error: "Choose a status from the list." });

export type SellRecordInput = z.output<typeof sellRecordSchema>;
