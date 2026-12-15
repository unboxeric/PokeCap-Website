/**
 * The choices offered by the contact and sell-to-us forms.
 *
 * `value` is what gets stored in the database (keep it short, lowercase and
 * stable: changing one orphans the rows already saved with it). `label` is
 * what people read, and can be reworded freely.
 *
 * No "server-only" import here, so the forms, the admin area and tests can all
 * share these lists.
 */

export interface FormOption {
  value: string;
  label: string;
}

export const CONTACT_TOPICS = [
  { value: "general", label: "A general question" },
  { value: "order", label: "An order I placed" },
  { value: "returns", label: "A return or a problem with an item" },
  { value: "product", label: "A card or product in the shop" },
  { value: "selling", label: "Selling cards to PokeCap" },
  { value: "other", label: "Something else" },
] as const satisfies readonly FormOption[];

/** Mirrors the shop's own categories, which is what the site description says PokeCap deals in. */
export const COLLECTION_TYPES = [
  { value: "singles", label: "Single cards" },
  { value: "sealed", label: "Sealed product" },
  { value: "graded", label: "Graded slabs" },
  { value: "mixed", label: "A mixed collection" },
  { value: "other", label: "Something else" },
] as const satisfies readonly FormOption[];

/**
 * TODO(owner): confirm which payout methods PokeCap really offers, then move
 * this list into src/config/site.ts. Until then the choices are deliberately
 * generic and the form says the payout is agreed with the offer.
 */
export const PAYOUT_OPTIONS = [
  { value: "undecided", label: "Not sure yet" },
  { value: "payment", label: "A payment" },
  { value: "store_credit", label: "Store credit" },
] as const satisfies readonly FormOption[];

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"];
export type CollectionType = (typeof COLLECTION_TYPES)[number]["value"];
export type PayoutOption = (typeof PAYOUT_OPTIONS)[number]["value"];

/** The label for a stored value, or the value itself when it is no longer in the list. */
export function optionLabel(options: readonly FormOption[], value: string | null | undefined): string {
  if (!value) return "";
  return options.find((option) => option.value === value)?.label ?? value;
}
