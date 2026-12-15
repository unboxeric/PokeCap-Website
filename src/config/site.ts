/**
 * Everything about the business that appears on the site lives here.
 * Edit this file to change contact details, social links and navigation
 * without touching page code.
 *
 * PokeCap's site is an information site: who we are, where we are vending
 * next, and two forms (sell us your cards, and a general contact form).
 * Nothing is bought or paid for on the site itself; every deal is agreed with
 * the owner afterwards. PokeCap does not sell cards through the site for now.
 *
 * Values marked TODO(owner) are placeholders to be confirmed by the owner.
 * A null value means "not confirmed yet": pages say so honestly, or leave the
 * detail out, instead of guessing.
 */
export const siteConfig = {
  name: "PokeCap",
  legalName: "PokeCap", // TODO(owner): registered business name, if any
  tagline: "We buy Pokémon cards",
  description:
    "PokeCap buys Pokémon cards and collections. Tell us what you have and we will get back to you, or come and find us at a show.",
  locale: "en",
  /** Locale and currency used to show money amounts (for example an offer in the admin area). */
  formatLocale: "en-CA",
  currency: "CAD",
  /** Decides what "today" is for the vending schedule. TODO(owner): confirm your time zone. */
  timeZone: "America/Toronto",

  contact: {
    email: "hello@pokecap.example", // TODO(owner): real contact address
    responseTime: "as soon as we can", // TODO(owner): say how quickly you usually reply, for example "within two business days"
  },

  social: {
    // TODO(owner): replace with the real profile links (leave "" to hide one)
    instagram: "",
    tiktok: "",
    youtube: "",
    whatnot: "",
  },

  /** Where PokeCap deals with people. The owner confirmed Canada and the United States. */
  serviceArea: "Canada and the United States",

  /** Facts about selling cards TO PokeCap, shown on /sell and /faq. */
  selling: {
    /** TODO(owner): how you pay people for their cards, for example ["e-Transfer", "PayPal", "Store credit"]. */
    payoutMethods: null as string[] | null,
    /** TODO(owner): how long it usually takes you to send an offer, for example "2 business days". */
    offerTime: null as string | null,
    /** TODO(owner): who pays postage when someone mails cards to you: "seller", "pokecap", or null if not decided. */
    postagePaidBy: null as "seller" | "pokecap" | null,
    /** TODO(owner): the smallest collection you will look at, for example "about 20 cards", or null for no minimum. */
    minimumCollection: null as string | null,
    /** TODO(owner): can people bring cards to you in person? Say where, or leave null. */
    inPerson: null as string | null,
  },

  nav: {
    primary: [
      { href: "/sell", label: "Sell us your cards" },
      { href: "/schedule", label: "Vending schedule" },
      { href: "/condition-guide", label: "Condition guide" },
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
    footer: [
      {
        heading: "Get started",
        links: [
          { href: "/sell", label: "Sell us your cards" },
          { href: "/schedule", label: "Vending schedule" },
          { href: "/contact", label: "Contact us" },
        ],
      },
      {
        heading: "Good to know",
        links: [
          { href: "/about", label: "About PokeCap" },
          { href: "/faq", label: "Questions" },
          { href: "/condition-guide", label: "Condition guide" },
        ],
      },
      {
        heading: "The small print",
        links: [
          { href: "/privacy", label: "Privacy" },
          { href: "/terms", label: "Terms" },
        ],
      },
    ],
  },

  /** Details for the legal pages: /privacy and /terms. */
  legal: {
    /**
     * While this is true, the legal pages show a "this is a draft" note.
     * TODO(owner): have both pages checked (ideally by a lawyer), fill in the
     * values below, then set this to false.
     */
    draft: true as boolean,
    /** Date the policies were last changed, as YYYY-MM-DD. Update it whenever you edit them. */
    lastUpdated: "2026-12-15",
    /** TODO(owner): the postal address of the business, shown on the privacy and terms pages. */
    businessAddress: null as string | null,
    /** TODO(owner): the law that governs your dealings, for example "the Province of Ontario, Canada". */
    governingLaw: null as string | null,
    /**
     * TODO(owner): how long you keep what people send through the forms before
     * deleting it, for example "12 months after our last email to you".
     * It is used in the sentence "We keep what you send us for ...".
     */
    submissionRetention: null as string | null,
  },

  legalNotice:
    "PokeCap is an independent card buyer and vendor and is not affiliated with, sponsored or endorsed by Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company. Pokémon and all related names are trademarks of their respective owners.",
} as const;

export type SiteConfig = typeof siteConfig;
