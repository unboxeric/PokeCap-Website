import { siteConfig } from "@/config/site";
import { shipsToText } from "@/lib/checkout/ships-to";
import type { ShippingConfig, ShippingRate } from "@/lib/checkout/shipping";
import { formatMoney, plural } from "@/lib/utils";
import { link, type LinkSpan } from "./rich-text";

/**
 * Business facts, read from src/config/site.ts and turned into ready-to-use
 * wording. Every content page takes its numbers from here, so a rate or an
 * address only ever has to be changed in one place: the config file.
 *
 * Pure functions, no "server-only" import, so they can be unit tested.
 */

const { contact, commerce } = siteConfig;
// Typed loosely on purpose, so the wording below copes if the owner sets freeOver to null.
const shipping: ShippingConfig = commerce.shipping;

export const SITE_NAME = siteConfig.name;

/** "you@example.com" as a clickable link. */
export function emailLink(text: string = contact.email): LinkSpan {
  return link(text, `mailto:${contact.email}`);
}

/** "3 to 7 business days" */
export function businessDays(rate: Pick<ShippingRate, "minDays" | "maxDays">): string {
  if (rate.minDays === rate.maxDays) return plural(rate.minDays, "business day");
  return `${rate.minDays} to ${rate.maxDays} business days`;
}

/** "Canadian Dollar", from the currency code in the config. Falls back to the code itself. */
export function currencyName(code: string = commerce.currency, locale: string = siteConfig.locale): string {
  try {
    return new Intl.DisplayNames([locale], { type: "currency" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** "CAD (Canadian Dollar)", or just the code when the name is not known. */
export function currencyLabel(code: string = commerce.currency): string {
  const name = currencyName(code);
  return name === code ? code : `${code} (${name})`;
}

export interface ShippingRow {
  key: "standard" | "parcel";
  label: string;
  /** What the rate is for, in plain words. */
  appliesTo: string;
  /** Price in minor units (cents), for the <Price> component. */
  amountCents: number;
  /** The same price as text, for sentences. */
  price: string;
  delivery: string;
}

/** The two flat rates, ready for a table. */
export function shippingRows(config: ShippingConfig = shipping, currency: string = commerce.currency): ShippingRow[] {
  return [
    {
      key: "standard",
      label: config.standard.label,
      appliesTo: "Orders made up only of single cards",
      amountCents: config.standard.amount,
      price: formatMoney(config.standard.amount, currency),
      delivery: businessDays(config.standard),
    },
    {
      key: "parcel",
      label: config.parcel.label,
      appliesTo: "Orders with sealed product, graded slabs or supplies in them",
      amountCents: config.parcel.amount,
      price: formatMoney(config.parcel.amount, currency),
      delivery: businessDays(config.parcel),
    },
  ];
}

/** "$150.00", or null when shipping is never free. */
export function freeShippingOver(config: ShippingConfig = shipping, currency: string = commerce.currency): string | null {
  return config.freeOver === null ? null : formatMoney(config.freeOver, currency);
}

/** "2026-12-15" -> "15 December 2026". Returns the input unchanged if it is not a date. */
export function formatPolicyDate(isoDate: string, locale: string = siteConfig.formatLocale): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/** The facts most pages need, gathered once. */
export const facts = {
  name: siteConfig.name,
  legalName: siteConfig.legalName,
  email: contact.email,
  responseTime: contact.responseTime,
  shipsTo: shipsToText(),
  shipsToCount: commerce.shipsTo.length,
  currency: commerce.currency,
  currencyLabel: currencyLabel(),
  shippingRows: shippingRows(),
  freeShippingOver: freeShippingOver(),
  maxPerListing: commerce.maxQuantityPerLine,
  reservationMinutes: commerce.reservationMinutes,
  shipsFrom: siteConfig.fulfilment.shipsFrom,
  dispatchBusinessDays: siteConfig.fulfilment.dispatchBusinessDays,
  packing: siteConfig.fulfilment.packing,
  authenticity: siteConfig.fulfilment.authenticity,
  returnsWindowDays: siteConfig.returns.windowDays,
  changeOfMindPostage: siteConfig.returns.changeOfMindPostage,
  acceptsOpenedSealed: siteConfig.returns.acceptsOpenedSealed,
  businessAddress: siteConfig.legal.businessAddress,
  governingLaw: siteConfig.legal.governingLaw,
  legalDraft: siteConfig.legal.draft,
  legalUpdated: siteConfig.legal.lastUpdated,
  legalNotice: siteConfig.legalNotice,
} as const;
