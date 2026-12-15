import { z } from "zod";
import { normaliseHttpsUrl } from "@/lib/forms/schemas";
import { EVENT_LIMITS } from "@/lib/schedule/types";
import {
  HIDDEN_LINE_MESSAGE,
  HIDDEN_TEXT_MESSAGE,
  cleanLine,
  cleanText,
  hasHiddenInLine,
  hasHiddenInText,
} from "./text";

/**
 * Validation for one entry on the vending schedule, as typed into the admin
 * form. The server action runs it on every save; the form also runs it in the
 * browser so slips show up straight away.
 *
 * Every limit mirrors a CHECK constraint on the vending_events table
 * (supabase/migrations/20261215000300_vending_schedule.sql) through
 * EVENT_LIMITS. No "server-only" import, so it can be unit tested.
 */

/** Input names, in the order the fields appear on the page. */
export const EVENT_FIELDS = [
  "title",
  "starts_on",
  "ends_on",
  "hours",
  "venue",
  "city",
  "details",
  "link",
  "published",
] as const;

/* ----------------------------------- dates ----------------------------------- */

const DATE_SHAPE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * True for a real calendar date written as YYYY-MM-DD. "2026-02-30" and
 * "2026-13-01" have the right shape but are not days, so they are refused.
 * Years are kept to a sensible range so a typo such as 0206 is caught.
 */
export function isRealDate(value: string): boolean {
  const match = DATE_SHAPE.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 2000 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const START_REQUIRED = "Choose the date the event starts.";
const DATE_MESSAGE = "Enter a real date, like 2027-03-14.";

const startsOnField = z
  .string({ error: START_REQUIRED })
  .transform((value) => value.trim())
  .pipe(z.string().min(1, START_REQUIRED).refine(isRealDate, DATE_MESSAGE));

/** Optional. Empty becomes null. */
const endsOnField = z
  .string()
  .optional()
  .transform((value) => (value ?? "").trim())
  .pipe(z.string().refine((value) => value === "" || isRealDate(value), DATE_MESSAGE))
  .transform((value) => (value === "" ? null : value));

/* ------------------------------------ text ----------------------------------- */

function tooLong(what: string, max: number) {
  return `${what} must be ${max.toLocaleString("en-US")} characters or fewer.`;
}

/** An optional one-line answer. Empty becomes null. */
function optionalLine(what: string, max: number) {
  return z
    .string()
    .optional()
    .transform((value) => cleanLine(value ?? ""))
    .pipe(
      z
        .string()
        .max(max, tooLong(what, max))
        .refine((value) => !hasHiddenInLine(value), HIDDEN_LINE_MESSAGE),
    )
    .transform((value) => (value === "" ? null : value));
}

const TITLE_REQUIRED = "Enter a name for the event.";

const titleField = z
  .string({ error: TITLE_REQUIRED })
  .transform(cleanLine)
  .pipe(
    z
      .string()
      .min(1, TITLE_REQUIRED)
      .max(EVENT_LIMITS.title, tooLong("The name", EVENT_LIMITS.title))
      .refine((value) => !hasHiddenInLine(value), HIDDEN_LINE_MESSAGE),
  );

/** Optional, and line breaks are welcome. Empty becomes null. */
const detailsField = z
  .string()
  .optional()
  .transform((value) => cleanText(value ?? ""))
  .pipe(
    z
      .string()
      .max(EVENT_LIMITS.details, tooLong("Details", EVENT_LIMITS.details))
      .refine((value) => !hasHiddenInText(value), HIDDEN_TEXT_MESSAGE),
  )
  .transform((value) => (value === "" ? null : value));

const LINK_MESSAGE = "Enter one link that starts with https://, like https://example.com/card-show.";

/**
 * Optional. Empty becomes null; anything else must be a safe https link
 * (no other scheme, no sign-in details inside it, a named website).
 * A link pasted without "https://" gets it added.
 */
const linkField = z
  .string()
  .optional()
  .transform((value) => (value ?? "").trim())
  .pipe(z.string().max(EVENT_LIMITS.link, tooLong("The link", EVENT_LIMITS.link)))
  .transform((value, context) => {
    if (value === "") return null;
    const href = normaliseHttpsUrl(value);
    if (!href || href.length > EVENT_LIMITS.link) {
      context.issues.push({ code: "custom", message: LINK_MESSAGE, input: value });
      return z.NEVER;
    }
    return href;
  });

/** A ticked checkbox arrives as "on"; an unticked one does not arrive at all. */
const publishedField = z
  .string()
  .optional()
  .transform((value) => value === "on" || value === "true");

/* ----------------------------------- schema ---------------------------------- */

export const eventSchema = z
  .object({
    title: titleField,
    starts_on: startsOnField,
    ends_on: endsOnField,
    hours: optionalLine("Hours", EVENT_LIMITS.hours),
    venue: optionalLine("The venue", EVENT_LIMITS.venue),
    city: optionalLine("The town or city", EVENT_LIMITS.city),
    details: detailsField,
    link: linkField,
    published: publishedField,
  })
  // Dates written as YYYY-MM-DD sort like text, so a plain comparison is enough.
  .refine((event) => !event.ends_on || event.ends_on >= event.starts_on, {
    path: ["ends_on"],
    message: "The last day cannot be before the first day.",
    // By default this check is skipped while any other field has a problem, which would hide it until
    // the next try. Run it whenever both dates themselves are fine, so every slip shows up at once.
    when: (payload) => {
      const event = payload.value as { starts_on?: unknown; ends_on?: unknown } | null | undefined;
      return (
        typeof event?.starts_on === "string" &&
        isRealDate(event.starts_on) &&
        (event.ends_on === null || (typeof event.ends_on === "string" && isRealDate(event.ends_on)))
      );
    },
  })
  // The same day twice means a one-day event, which is stored without an end date.
  .transform((event) => ({ ...event, ends_on: event.ends_on === event.starts_on ? null : event.ends_on }));

export type EventInput = z.output<typeof eventSchema>;
