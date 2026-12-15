import { z } from "zod";
import { fieldErrorsFrom } from "./form-state";
import {
  COLLECTION_TYPES,
  CONTACT_TOPICS,
  PAYOUT_OPTIONS,
  type CollectionType,
  type ContactTopic,
  type PayoutOption,
} from "./options";

/**
 * Validation for the public forms.
 *
 * The server actions in ./actions.ts are the authority: they run these schemas
 * on every submit. The contact and sell forms also run them in the browser,
 * purely so people hear about a slip straight away.
 *
 * Every limit below mirrors a CHECK constraint in
 * supabase/migrations/20261215000000_initial_schema.sql. If a limit changes
 * there, change it here too. (JavaScript counts string length in UTF-16 units
 * and Postgres counts characters, so text that passes here always fits there.)
 *
 * No "server-only" import, so this file can be unit tested on its own.
 */
export const FORM_LIMITS = {
  name: 120,
  email: 320,
  orderNumber: 24,
  message: 4000,
  description: 4000,
  photoLink: 1000,
  estimatedCountMax: 1_000_000,
  source: 40,
} as const;

/** Input names, in the order the fields appear on the page. */
export const CONTACT_FIELDS = ["name", "email", "topic", "order_number", "message"] as const;
export const SELL_FIELDS = [
  "name",
  "email",
  "collection_type",
  "estimated_count",
  "description",
  "photo_link",
  "preferred_payout",
] as const;
export const NEWSLETTER_FIELDS = ["email", "source"] as const;

/* --------------------------------- cleaning --------------------------------- */

/**
 * Characters that have no place in a one-line answer: control characters
 * (including tabs and line breaks), Unicode line separators, and the
 * direction-override marks that can make text display as something it is not.
 */
const HIDDEN_IN_LINE = /[\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069]/u;
/** In longer text, line breaks and tabs are fine; every other control character is not. */
const HIDDEN_IN_TEXT = /[^\P{Cc}\n\t]/u;

const HIDDEN_LINE_MESSAGE = "Remove any line breaks or hidden characters and try again.";
const HIDDEN_TEXT_MESSAGE = "This text contains hidden control characters. Remove them and try again.";

function cleanLine(value: string): string {
  return value.normalize("NFC").trim();
}

/** Browsers send line breaks as CR LF; store them as plain LF. */
function cleanText(value: string): string {
  return value.normalize("NFC").replace(/\r\n?/g, "\n").trim();
}

/* ------------------------------ field builders ------------------------------ */

/** A required one-line answer. */
function lineField(max: number, required: string, tooLong: string) {
  return z
    .string({ error: required })
    .transform(cleanLine)
    .pipe(
      z
        .string()
        .min(1, required)
        .max(max, tooLong)
        .refine((value) => !HIDDEN_IN_LINE.test(value), HIDDEN_LINE_MESSAGE),
    );
}

/** A required longer answer, where line breaks are welcome. */
function textField(max: number, required: string, tooLong: string) {
  return z
    .string({ error: required })
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(1, required)
        .max(max, tooLong)
        .refine((value) => !HIDDEN_IN_TEXT.test(value), HIDDEN_TEXT_MESSAGE),
    );
}

function choiceField<Value extends string>(options: readonly { value: Value }[], message: string) {
  const values = options.map((option) => option.value) as [Value, ...Value[]];
  return z.enum(values, { error: message });
}

const emailField = z
  .string({ error: "Enter your email address." })
  // Lower-cased so one person is one address (the newsletter table requires it).
  .transform((value) => cleanLine(value).toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "Enter your email address.")
      .max(FORM_LIMITS.email, `Email address must be ${FORM_LIMITS.email} characters or fewer.`),
  )
  .pipe(z.email("Enter an email address like name@example.com."));

const nameField = lineField(
  FORM_LIMITS.name,
  "Enter your name.",
  `Name must be ${FORM_LIMITS.name} characters or fewer.`,
);

/** Optional. Order numbers look like PC-1A2B3C4D; a leading "#" and lower case are forgiven. */
const orderNumberField = z
  .string({ error: "Enter the order number as text, like PC-1A2B3C4D." })
  .transform((value) => cleanLine(value).replace(/^#\s*/, "").toUpperCase())
  .pipe(
    z
      .string()
      .max(FORM_LIMITS.orderNumber, `Order number must be ${FORM_LIMITS.orderNumber} characters or fewer.`)
      .regex(/^[A-Z0-9-]*$/, "Order numbers only use letters, numbers and hyphens, like PC-1A2B3C4D."),
  )
  .transform((value) => (value === "" ? null : value));

/** "1,200" and "1 200" are read as 1200. */
const estimatedCountField = z
  .string({ error: "Enter roughly how many cards or items you have." })
  .transform((value) => value.trim().replace(/[\s,]/g, ""))
  .pipe(
    z
      .string()
      .min(1, "Enter roughly how many cards or items you have. A guess is fine.")
      .regex(/^\d{1,12}$/, "Enter a whole number, like 250."),
  )
  .transform(Number)
  .pipe(
    z
      .number()
      .min(1, "Enter a number of 1 or more.")
      .max(FORM_LIMITS.estimatedCountMax, "Enter a number of 1,000,000 or fewer."),
  );

/**
 * Turns what someone pasted into a safe link, or null when it is not one.
 * Only https links to a named website are accepted: no other scheme
 * (javascript:, data:, http:), no sign-in details inside the link, and no
 * bare IP addresses or local machine names. A link pasted without its
 * "https://" gets it added.
 */
export function normaliseHttpsUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value || /\s/.test(value) || HIDDEN_IN_LINE.test(value)) return null;

  const withScheme = value.includes("://") ? value : `https://${value}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname;
  const looksLikeIpAddress = /^[\d.]+$/.test(host) || host.startsWith("[");
  if (!host.includes(".") || host.startsWith(".") || host.endsWith(".") || looksLikeIpAddress) return null;
  return url.href;
}

const PHOTO_LINK_MESSAGE = "Enter a link that starts with https://, like https://photos.example.com/my-album.";

/** Optional. Empty becomes null; anything else must be a safe https link. */
const photoLinkField = z
  .string({ error: PHOTO_LINK_MESSAGE })
  .transform((value) => value.trim())
  .pipe(z.string().max(FORM_LIMITS.photoLink, `Link must be ${FORM_LIMITS.photoLink} characters or fewer.`))
  .transform((value, context) => {
    if (value === "") return null;
    const href = normaliseHttpsUrl(value);
    if (!href || href.length > FORM_LIMITS.photoLink) {
      context.issues.push({ code: "custom", message: PHOTO_LINK_MESSAGE, input: value });
      return z.NEVER;
    }
    return href;
  });

/**
 * Where on the site someone signed up. It comes from a hidden input, so a
 * strange value is replaced rather than shown to the visitor as an error.
 */
const sourceField = z
  .string()
  .catch("")
  .transform((value) => value.trim().toLowerCase())
  .transform((value) => (/^[a-z0-9][a-z0-9_-]*$/.test(value) && value.length <= FORM_LIMITS.source ? value : "site"));

/* ---------------------------------- schemas ---------------------------------- */

export const contactSchema = z.object({
  name: nameField,
  email: emailField,
  topic: choiceField<ContactTopic>(CONTACT_TOPICS, "Choose what your message is about."),
  order_number: orderNumberField,
  message: textField(
    FORM_LIMITS.message,
    "Enter your message.",
    `Message must be ${FORM_LIMITS.message.toLocaleString("en-US")} characters or fewer.`,
  ),
});

export const sellSchema = z.object({
  name: nameField,
  email: emailField,
  collection_type: choiceField<CollectionType>(COLLECTION_TYPES, "Choose what you would like to sell."),
  estimated_count: estimatedCountField,
  description: textField(
    FORM_LIMITS.description,
    "Tell us a little about what you have.",
    `Description must be ${FORM_LIMITS.description.toLocaleString("en-US")} characters or fewer.`,
  ),
  photo_link: photoLinkField,
  preferred_payout: choiceField<PayoutOption>(PAYOUT_OPTIONS, "Choose how you would prefer to be paid."),
});

export const newsletterSchema = z.object({
  email: emailField,
  source: sourceField,
});

export type ContactInput = z.output<typeof contactSchema>;
export type SellInput = z.output<typeof sellSchema>;
export type NewsletterInput = z.output<typeof newsletterSchema>;

/* --------------------------------- validating -------------------------------- */

export type Validation<Data> = { success: true; data: Data } | { success: false; fieldErrors: Record<string, string> };

/** Runs a schema over submitted values and returns either clean data or one message per field. */
export function validateForm<Schema extends z.ZodType>(
  schema: Schema,
  values: Record<string, string>,
): Validation<z.output<Schema>> {
  const result = schema.safeParse(values);
  if (result.success) return { success: true, data: result.data };
  return { success: false, fieldErrors: fieldErrorsFrom(result.error) };
}

/** The same check, shaped for the browser: one message per field, or null when all is well. */
export function fieldProblems(schema: z.ZodType, values: Record<string, string>): Record<string, string> | null {
  const result = validateForm(schema, values);
  return result.success ? null : result.fieldErrors;
}
