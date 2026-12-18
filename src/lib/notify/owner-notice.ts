/**
 * The words of the short email the owner gets when someone sends a form.
 * Pure functions, no "server-only" import, so they can be unit tested.
 *
 * What a visitor typed is untrusted. It only ever goes into the BODY of the
 * email, as plain text (no HTML is sent at all). The subject is fixed wording
 * of our own, and nothing a visitor typed goes into any header, so a name
 * with a line break in it cannot add a recipient or change the subject.
 */

export type NoticeForm = "sell" | "contact";

export interface OwnerNoticeInput {
  form: NoticeForm;
  /** The id of the saved row, if the database sent it back. */
  id: string | null;
  /** What the visitor typed as their name and email address. Untrusted. */
  name: string;
  email: string;
  /** Where the site lives, for example "https://pokecap.ca". */
  siteUrl: string;
}

export interface OwnerNotice {
  subject: string;
  text: string;
}

/** Fixed subjects: never built from anything a visitor typed. */
export const NOTICE_SUBJECTS: Record<NoticeForm, string> = {
  sell: "New sell request on PokeCap",
  contact: "New message on PokeCap",
};

const FORM_NAMES: Record<NoticeForm, string> = {
  sell: "Sell us your cards",
  contact: "Contact",
};

const ADMIN_LISTS: Record<NoticeForm, string> = {
  sell: "/admin/sell-requests",
  contact: "/admin/messages",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Control characters (line breaks included), and the invisible characters
 * that can flip the direction of text, so one field cannot pretend to be
 * several lines of the email or hide what it says. (The zero-width joiner
 * that holds some emoji together is left alone.)
 */
const UNSAFE_CHARACTERS = /[\p{Cc}\u200b\u200c\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/gu;

/** One tidy line of at most `max` characters, or "(not given)". */
export function oneLine(value: string | null | undefined, max: number): string {
  const text = (value ?? "").replace(UNSAFE_CHARACTERS, " ").replace(/\s+/g, " ").trim();
  if (!text) return "(not given)";
  // Array.from counts characters, not UTF-16 halves, so an emoji is never cut in two.
  const characters = Array.from(text);
  return characters.length > max ? `${characters.slice(0, max - 1).join("")}…` : text;
}

/**
 * The link to the submission in the admin area. Only a real row id is put
 * into the address; anything else links to the list instead.
 */
export function adminLinkFor(form: NoticeForm, id: string | null, siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, "");
  const list = `${base}${ADMIN_LISTS[form]}`;
  return id && UUID.test(id) ? `${list}/${id.toLowerCase()}` : list;
}

/** Subject and plain-text body of the notice. */
export function buildOwnerNotice(input: OwnerNoticeInput): OwnerNotice {
  const what = input.form === "sell" ? "a sell request" : "a message";
  const text = [
    `Someone sent ${what} through the PokeCap website.`,
    "",
    `Form: ${FORM_NAMES[input.form]}`,
    `Name: ${oneLine(input.name, 120)}`,
    `Email: ${oneLine(input.email, 320)}`,
    "",
    "Read it, and reply, in the admin area:",
    adminLinkFor(input.form, input.id, input.siteUrl),
    "",
    "The name and email above are what the visitor typed; they have not been checked.",
    "You get this email because NOTIFY_EMAIL is set for the website.",
  ].join("\n");

  return { subject: NOTICE_SUBJECTS[input.form], text };
}
