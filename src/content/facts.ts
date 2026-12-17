import { siteConfig } from "@/config/site";
import { link, type LinkSpan } from "./rich-text";

/**
 * Business facts, read from src/config/site.ts and turned into ready-to-use
 * wording. Every content page takes its facts from here, so a detail only
 * ever has to be changed in one place: the config file.
 *
 * Several values in the config are `null` until the owner confirms them. The
 * helpers below never guess: the pages either leave the detail out or say
 * "we will confirm this by email".
 *
 * Pure functions, no "server-only" import, so they can be unit tested.
 */

const { contact, selling, legal } = siteConfig;

/** "you@example.com" as a clickable link. */
export function emailLink(text: string = contact.email): LinkSpan {
  return link(text, `mailto:${contact.email}`);
}

/** "2026-12-15" -> "December 15, 2026". Returns the input unchanged if it is not a date. */
export function formatPolicyDate(isoDate: string, locale: string = siteConfig.formatLocale): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    date,
  );
}

/** ["a", "b", "c"] -> "a, b or c". Used for lists of choices, such as ways to be paid. */
export function joinWithOr(items: readonly string[], locale: string = siteConfig.locale): string {
  return new Intl.ListFormat(locale, { style: "long", type: "disjunction" }).format(items);
}

/**
 * A word from the config as it reads in the middle of a sentence: "Cash" ->
 * "cash". A name with a capital after its first letter, such as "e-Transfer"
 * or "PayPal", is a brand and keeps its own spelling.
 */
function inSentence(word: string): string {
  const rest = word.slice(1);
  return rest === rest.toLowerCase() ? word.charAt(0).toLowerCase() + rest : word;
}

/**
 * The ways PokeCap pays, for the middle of a sentence:
 * ["Cash", "e-Transfer", "Trade"] -> "cash, e-Transfer or trade".
 * Every page that lists them uses this, so they always read the same way.
 */
export function payoutList(methods: readonly string[]): string {
  return joinWithOr(methods.map(inSentence));
}

/** A value from the config with stray spaces removed, or null when it is empty or not set. */
function confirmed(value: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Ways PokeCap pays for cards, or null while the owner has not confirmed any. */
function confirmedList(values: readonly string[] | null): readonly string[] | null {
  const cleaned = (values ?? []).map((value) => value.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : null;
}

/** The facts the content pages need, gathered once. A `null` means "not confirmed yet". */
export const facts = {
  name: siteConfig.name,
  legalName: siteConfig.legalName,
  email: contact.email,
  responseTime: contact.responseTime,
  serviceArea: siteConfig.serviceArea,
  payoutMethods: confirmedList(selling.payoutMethods),
  offerTime: confirmed(selling.offerTime),
  postagePaidBy: selling.postagePaidBy,
  minimumCollection: confirmed(selling.minimumCollection),
  inPerson: confirmed(selling.inPerson),
  businessAddress: confirmed(legal.businessAddress),
  governingLaw: confirmed(legal.governingLaw),
  submissionRetention: confirmed(legal.submissionRetention),
  legalDraft: legal.draft,
  legalUpdated: legal.lastUpdated,
  legalNotice: siteConfig.legalNotice,
} as const;

/** "Instagram", "TikTok", ... for the profile links the owner has filled in. Empty ones are left out. */
const SOCIAL_LABELS: Record<keyof typeof siteConfig.social, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  whatnot: "Whatnot",
};

export interface SocialProfile {
  key: string;
  label: string;
  href: string;
}

/** Only https links are shown, so a typo in the config can never become a strange link on the page. */
export function socialProfiles(social: Record<string, string> = siteConfig.social): SocialProfile[] {
  return (Object.keys(SOCIAL_LABELS) as (keyof typeof SOCIAL_LABELS)[])
    .map((key) => ({ key, label: SOCIAL_LABELS[key], href: (social[key] ?? "").trim() }))
    .filter((profile) => profile.href.startsWith("https://"));
}
