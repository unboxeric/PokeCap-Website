import { formatMoney } from "@/lib/utils";

/**
 * The "why buy here" points on the home page.
 *
 * Every sentence is built from a value in src/config/site.ts. If a value is
 * missing (null, empty or not there at all) its point is simply left out, so
 * the page never claims something the owner has not confirmed.
 */

export type ReasonIcon = "packing" | "condition" | "shipping" | "photos" | "checked" | "replies";

export interface Reason {
  id: ReasonIcon;
  title: string;
  body: string;
  link?: { href: string; label: string };
}

interface Rate {
  amount: number;
}

/**
 * The parts of siteConfig used here. Typed loosely on purpose, so editing a
 * value in src/config/site.ts can never cause a type error in this file.
 */
export interface ReasonFacts {
  contact: { responseTime: string | null };
  commerce: {
    currency: string;
    shipping: { standard: Rate; parcel: Rate; freeOver: number | null };
  };
  fulfilment: {
    packing: string | null;
    authenticity: string | null;
    /**
     * Not in src/config/site.ts yet. When the owner adds
     * `photosOnRequest: true` under `fulfilment`, the "photos" point appears.
     */
    photosOnRequest?: boolean;
  };
}

const filled = (value: string | null | undefined) => (value?.trim() ? value.trim() : null);

export function buildReasons(facts: ReasonFacts, shipsTo: string | null): Reason[] {
  const reasons: Reason[] = [];
  const { currency, shipping } = facts.commerce;
  const money = (cents: number) => formatMoney(cents, currency);

  const packing = filled(facts.fulfilment.packing);
  if (packing) {
    reasons.push({ id: "packing", title: "Sleeved and top-loaded", body: packing });
  }

  reasons.push({
    id: "condition",
    title: "Honest condition grades",
    body: "Singles are listed with a condition grade, from Near Mint to Damaged. The condition guide shows what each one means.",
    link: { href: "/condition-guide", label: "Read the condition guide" },
  });

  const letter = `tracked letter for ${money(shipping.standard.amount)}`;
  const parcel = `tracked parcel for ${money(shipping.parcel.amount)}`;
  const rates =
    shipping.freeOver === null
      ? `Singles go by ${letter}. Orders with sealed product, slabs or supplies go by ${parcel}.`
      : `Below that, singles go by ${letter} and orders with sealed product, slabs or supplies go by ${parcel}.`;
  reasons.push({
    id: "shipping",
    title: shipping.freeOver === null ? "Tracked shipping" : `Free shipping from ${money(shipping.freeOver)}`,
    body: shipsTo ? `${rates} We ship to ${shipsTo}.` : rates,
    link: { href: "/shipping-returns", label: "Shipping and returns" },
  });

  if (facts.fulfilment.photosOnRequest === true) {
    reasons.push({
      id: "photos",
      title: "Photos of the exact card",
      body: "Want to see the copy you would get before you buy? Ask, and we send you photos of it.",
      link: { href: "/contact", label: "Ask for photos" },
    });
  }

  const authenticity = filled(facts.fulfilment.authenticity);
  if (authenticity) {
    reasons.push({ id: "checked", title: "Checked before listing", body: authenticity });
  }

  const responseTime = filled(facts.contact.responseTime);
  if (responseTime) {
    reasons.push({
      id: "replies",
      title: "Questions answered",
      body: `Question about a card or an order? Send us a message and we reply ${responseTime}.`,
      link: { href: "/contact", label: "Contact us" },
    });
  }

  return reasons;
}
