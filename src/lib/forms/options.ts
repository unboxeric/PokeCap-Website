import { siteConfig } from "@/config/site";

/**
 * The choices offered by the contact and sell-to-us forms.
 *
 * `value` is the short key that gets stored in the database (keep it short,
 * lowercase and stable: changing one orphans the rows already saved with it).
 * `label` is what people read, and can be reworded freely.
 *
 * To show a stored key as words (in the admin area, say), use
 * `optionLabel(list, key)` with the matching list from this file.
 *
 * No "server-only" import here, so the forms, the admin area and tests can all
 * share these lists.
 */

export interface FormOption {
  value: string;
  label: string;
}

/**
 * Stored in contact_messages.topic. The order follows what /contact invites
 * people to ask about: selling to us, buying from us, a show, a meetup.
 */
export const CONTACT_TOPICS = [
  { value: "general", label: "A general question" },
  { value: "selling", label: "Selling cards to PokeCap" },
  { value: "buying", label: "Buying cards from us" },
  { value: "show", label: "An upcoming show" },
  { value: "meetup", label: "Arranging a meetup" },
  { value: "other", label: "Something else" },
] as const satisfies readonly FormOption[];

/** Stored in sell_submissions.collection_type. */
export const COLLECTION_TYPES = [
  { value: "singles", label: "Single cards" },
  { value: "sealed", label: "Sealed product" },
  { value: "graded", label: "Graded cards" },
  { value: "mixed", label: "A mixed collection" },
  { value: "other", label: "Something else" },
] as const satisfies readonly FormOption[];

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"];
export type CollectionType = (typeof COLLECTION_TYPES)[number]["value"];

/* ------------------------------ ways to be paid ------------------------------ */

/** The database allows 40 characters for sell_submissions.preferred_payout. */
const PAYOUT_KEY_MAX = 40;

/** Always the first choice, and the one picked until the seller chooses another. */
export const PAYOUT_UNDECIDED = { value: "undecided", label: "Not sure yet" } as const satisfies FormOption;

/**
 * Offered while `selling.payoutMethods` in src/config/site.ts is still empty.
 * They name no payment method, because none has been confirmed: they only ask
 * whether the seller would rather settle up from home or face to face.
 */
export const GENERIC_PAYOUT_OPTIONS = [
  PAYOUT_UNDECIDED,
  { value: "sent", label: "A payment sent to me" },
  { value: "in_person", label: "In person, at a show" },
] as const satisfies readonly FormOption[];

/**
 * The key stored for a payout method the owner typed into the config:
 * "e-Transfer" becomes "e_transfer", "Store credit" becomes "store_credit".
 * Returns "" when nothing usable is left (a name made only of symbols, say).
 */
export function payoutKey(label: string): string {
  return label
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // the accent marks NFKD splits off: "Café" -> "Cafe"
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .slice(0, PAYOUT_KEY_MAX)
    .replace(/^_+|_+$/g, "");
}

/**
 * The choices for "How would you prefer to be paid?".
 *
 * With payout methods confirmed in the config, the list is "Not sure yet"
 * followed by exactly those methods, in the owner's order and wording.
 * Without them it is the generic list above.
 */
export function payoutOptions(methods: readonly string[] | null | undefined): readonly FormOption[] {
  const options: FormOption[] = [PAYOUT_UNDECIDED];
  for (const method of methods ?? []) {
    const label = method.trim();
    const value = payoutKey(label);
    // Skip blanks and anything that would store the same key twice.
    if (!label || !value || options.some((option) => option.value === value)) continue;
    options.push({ value, label });
  }
  return options.length > 1 ? options : GENERIC_PAYOUT_OPTIONS;
}

/** What the sell form offers today. Stored in sell_submissions.preferred_payout. */
export const PAYOUT_OPTIONS: readonly FormOption[] = payoutOptions(siteConfig.selling.payoutMethods);

/**
 * For turning a STORED payout key back into words. It is today's choices plus
 * the generic ones, so a request sent before the owner confirmed the payout
 * methods still reads "A payment sent to me" rather than "sent".
 */
export const PAYOUT_LABELS: readonly FormOption[] = [
  ...PAYOUT_OPTIONS,
  ...GENERIC_PAYOUT_OPTIONS.filter((generic) => !PAYOUT_OPTIONS.some((option) => option.value === generic.value)),
];

/** The label for a stored value, or the value itself when it is no longer in the list. */
export function optionLabel(options: readonly FormOption[], value: string | null | undefined): string {
  if (!value) return "";
  return options.find((option) => option.value === value)?.label ?? value;
}
