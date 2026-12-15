/**
 * Everything about the business that appears on the site lives here.
 * Edit this file to change contact details, social links, shipping rules
 * and navigation without touching page code.
 *
 * Values marked TODO(owner) are placeholders to be confirmed by the owner.
 */
export const siteConfig = {
  name: "PokeCap",
  legalName: "PokeCap", // TODO(owner): registered business name, if any
  tagline: "Pokémon cards, picked by collectors",
  description:
    "PokeCap sells Pokémon singles, sealed product and graded slabs, and buys collections. Every order is sleeved, top-loaded and tracked.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "en",

  contact: {
    email: "hello@pokecap.example", // TODO(owner): real support address
    responseTime: "within one business day",
  },

  social: {
    // TODO(owner): replace with the real profile links (leave "" to hide one)
    instagram: "",
    tiktok: "",
    youtube: "",
    whatnot: "",
  },

  commerce: {
    /** ISO 4217 currency code used for every price on the site. */
    currency: "USD", // TODO(owner): confirm selling currency
    /** ISO country codes Stripe Checkout will accept for shipping. */
    shipsTo: ["US", "CA"] as string[], // TODO(owner): confirm shipping countries
    /** Flat shipping rates in minor units (cents). */
    shipping: {
      standard: { label: "Tracked letter (singles)", amount: 499, minDays: 3, maxDays: 7 },
      parcel: { label: "Tracked parcel (sealed and slabs)", amount: 999, minDays: 2, maxDays: 6 },
      freeOver: 15000,
    },
    /** A cart may hold at most this many of a single listing. */
    maxQuantityPerLine: 12,
    /** Minutes a Stripe Checkout session holds stock before it is released. */
    reservationMinutes: 30,
  },

  nav: {
    primary: [
      { href: "/shop", label: "Shop" },
      { href: "/shop?category=singles", label: "Singles" },
      { href: "/shop?category=sealed", label: "Sealed" },
      { href: "/shop?category=graded", label: "Graded" },
      { href: "/sell", label: "Sell to us" },
    ],
    footer: [
      {
        heading: "Shop",
        links: [
          { href: "/shop", label: "All cards" },
          { href: "/shop?category=singles", label: "Singles" },
          { href: "/shop?category=sealed", label: "Sealed product" },
          { href: "/shop?category=graded", label: "Graded slabs" },
          { href: "/shop?category=accessories", label: "Sleeves and supplies" },
        ],
      },
      {
        heading: "PokeCap",
        links: [
          { href: "/about", label: "About us" },
          { href: "/sell", label: "Sell your cards" },
          { href: "/contact", label: "Contact" },
          { href: "/faq", label: "Questions" },
        ],
      },
      {
        heading: "Orders",
        links: [
          { href: "/account", label: "Your account" },
          { href: "/shipping-returns", label: "Shipping and returns" },
          { href: "/privacy", label: "Privacy" },
          { href: "/terms", label: "Terms" },
        ],
      },
    ],
  },

  legalNotice:
    "PokeCap is an independent seller and is not affiliated with, sponsored or endorsed by Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company. Pokémon and all related names are trademarks of their respective owners.",
} as const;

export type SiteConfig = typeof siteConfig;
