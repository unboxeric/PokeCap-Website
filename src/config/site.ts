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
  /** Locale used to format prices and dates. */
  formatLocale: "en-CA",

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
    currency: "CAD",
    /** ISO country codes Stripe Checkout will accept for shipping. */
    shipsTo: ["CA", "US"] as string[],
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
          { href: "/condition-guide", label: "Condition guide" },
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

  /**
   * How orders are sent out. A null value means "not confirmed yet": the pages
   * that use it say so honestly instead of guessing.
   */
  fulfilment: {
    /** TODO(owner): where parcels are posted from, for example "Ontario, Canada". */
    shipsFrom: null as string | null,
    /** TODO(owner): how many business days it takes you to post an order after payment, for example 2. */
    dispatchBusinessDays: null as number | null,
    /** TODO(owner): confirm this matches how you really pack cards. Taken from the site description above. */
    packing: "Every order is sleeved, top-loaded and sent with tracking.",
    /** TODO(owner): one or two sentences on how you check that cards are genuine before listing them. */
    authenticity: null as string | null,
  },

  /** Returns policy values, shown on /shipping-returns, /faq and /terms. */
  returns: {
    /** TODO(owner): how many days after delivery a buyer has to ask for a return, for example 14. */
    windowDays: null as number | null,
    /** TODO(owner): who pays the postage on a change-of-mind return: "buyer" or "seller". */
    changeOfMindPostage: null as "buyer" | "seller" | null,
    /** TODO(owner): can opened sealed product be returned? Most card shops say no. */
    acceptsOpenedSealed: null as boolean | null,
  },

  /** Details for the legal pages: /privacy, /terms and /shipping-returns. */
  legal: {
    /**
     * While this is true, the legal pages show a "this is a draft" note.
     * TODO(owner): have the three pages checked (ideally by a lawyer), fill in
     * the values below, then set this to false.
     */
    draft: true as boolean,
    /** Date the policies were last changed, as YYYY-MM-DD. Update it whenever you edit them. */
    lastUpdated: "2026-12-15",
    /** TODO(owner): the postal address of the business, shown on the privacy and terms pages. */
    businessAddress: null as string | null,
    /** TODO(owner): the law that governs sales, for example "the Province of Ontario, Canada". */
    governingLaw: null as string | null,
  },

  legalNotice:
    "PokeCap is an independent seller and is not affiliated with, sponsored or endorsed by Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company. Pokémon and all related names are trademarks of their respective owners.",
} as const;

export type SiteConfig = typeof siteConfig;
