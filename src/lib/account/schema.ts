import { z } from "zod";
import { fieldErrorsFrom } from "@/lib/forms/form-state";

/**
 * Validation for everything the account area accepts from the browser.
 *
 * The server actions in ./actions.ts run these on every call. The settings
 * form also runs its schema in the browser, purely so a slip is caught
 * straight away. No "server-only" import, so this file can be unit tested.
 */

const UUID = z.uuid();

/** True for a well-formed UUID. Checked before any ID from an address or a button reaches the database. */
export function isUuid(value: unknown): value is string {
  return UUID.safeParse(value).success;
}

/** What the wishlist button may send: which listing, and whether it should end up saved. */
export const wishlistInputSchema = z.strictObject({
  productId: z.uuid(),
  /** Left out, the server flips whatever the current state is. */
  save: z.boolean().optional(),
});

/* -------------------------------- settings -------------------------------- */

/** Mirrors the CHECK constraint on profiles.display_name in supabase/migrations. */
export const DISPLAY_NAME_MAX = 80;

/** Input names of the settings form, in the order they appear. */
export const SETTINGS_FIELDS = ["display_name", "marketing_opt_in"] as const;

/**
 * Control characters (including line breaks) and the direction-override marks
 * that can make a name display as something it is not.
 */
const HIDDEN_IN_LINE = /[\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069]/u;

export const settingsSchema = z.object({
  /** Optional. An empty answer clears the name. */
  display_name: z
    .string({ error: "Enter your name as text." })
    .transform((value) => value.normalize("NFC").trim())
    .pipe(
      z
        .string()
        .max(DISPLAY_NAME_MAX, `Name must be ${DISPLAY_NAME_MAX} characters or fewer.`)
        .refine((value) => !HIDDEN_IN_LINE.test(value), "Remove any line breaks or hidden characters and try again."),
    )
    .transform((value) => (value === "" ? null : value)),
  /** A checkbox: browsers send "on" when it is ticked and nothing at all when it is not. */
  marketing_opt_in: z
    .string()
    .optional()
    .transform((value) => value === "on" || value === "true"),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

/** For the instant check in the browser: one message per field, or null when all is well. */
export function settingsProblems(values: Record<string, string>): Record<string, string> | null {
  const result = settingsSchema.safeParse(values);
  return result.success ? null : fieldErrorsFrom(result.error);
}
