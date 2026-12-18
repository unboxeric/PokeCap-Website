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
  tagline: "We buy Pokémon cards in Ottawa",
  description:
    "PokeCap buys Pokémon cards and collections in Ottawa and sells in person at card shows and local meetups. Tell us what you have or see where we are next.",
  locale: "en-CA",
  /** Read aloud by screen readers when the share image is shown, and used by social networks. */
  shareImageAlt: "PokeCap: Pokémon card buyer and vendor in Ottawa",
  /** The line under the logo on the share image (src/lib/seo/share-image.tsx). */
  shareImageTagline: "Pokémon card buyer and vendor in Ottawa",
  /** The web address people type, without "https://". Printed on the share images. */
  domain: "pokecap.ca",
  /**
   * Search engine ownership codes. TODO(owner): to prove to Google Search
   * Console or Bing Webmaster Tools that you own the site, choose the
   * "HTML tag" method there, copy only the code inside content="..." and paste
   * it here between quotes, for example google: "abc123". Leave null if you
   * verified another way (a DNS TXT record at your domain provider also works).
   */
  searchVerification: {
    google: null as string | null,
    bing: null as string | null,
  },
  /** Locale and currency used to show money amounts (for example an offer in the admin area). */
  formatLocale: "en-CA",
  currency: "CAD",
  /**
   * Scrolling feel. false = the browser's own scrolling (fastest, smoothest).
   * true = eased "floaty" wheel scrolling with Lenis.
   */
  smoothScroll: false as boolean,
  /** Decides what "today" is for the vending schedule. TODO(owner): confirm your time zone. */
  timeZone: "America/Toronto",

  contact: {
    email: "pokecapcollects@gmail.com" as string,
    responseTime: "as soon as we can", // TODO(owner): say how quickly you usually reply, for example "within two business days"
  },

  social: {
    // TODO(owner): replace with the real profile links (leave "" to hide one)
    instagram: "https://www.instagram.com/pokecapcollects/" as string,
    tiktok: "" as string,
    youtube: "" as string,
    whatnot: "" as string,
  },

  /** Where PokeCap deals with people. The owner confirmed Canada and the United States. */
  serviceArea: "Canada and the United States",

  /** The countries in `serviceArea`, as two-letter codes, for search engines. Keep the two in step. */
  serviceCountries: ["CA", "US"] as readonly string[],

  /**
   * Where the business is based. The owner confirmed Ottawa. There is no shop
   * to visit, so no street address is shown anywhere on the site.
   */
  location: {
    city: "Ottawa",
    region: "Ontario",
    regionCode: "ON",
    country: "Canada",
    countryCode: "CA",
    /** A public address people can visit, or null when there is none. */
    streetAddress: null as string | null,
  },

  /**
   * Meeting PokeCap in person (owner confirmed): at its table at card shows,
   * and at meetups arranged in the Ottawa area.
   */
  inPerson: {
    shows: true,
    meetups: true,
    meetupArea: "the Ottawa area",
    /**
     * PokeCap also SELLS cards in person, at its show table and at arranged
     * meetups. Never through this website: there is no online shop.
     */
    sellsCards: true,
  },

  /** Facts about selling cards TO PokeCap, shown on /sell and /faq. */
  selling: {
    /** How you pay people for their cards (owner confirmed). */
    payoutMethods: ["Cash", "e-Transfer", "Trade"] as string[] | null,
    /**
     * How long an offer usually takes. The owner says it depends on the collection,
     * so this stays null and the pages say "we will confirm this by email".
     */
    offerTime: null as string | null,
    /** Who pays postage when cards are mailed: null means "agreed by email" (owner confirmed). */
    postagePaidBy: null as "seller" | "pokecap" | null,
    /** The smallest collection you will look at: null means no minimum (owner confirmed). */
    minimumCollection: null as string | null,
    /** Where people can bring cards in person. Shown as a sentence on /sell, /faq and /schedule. */
    inPerson: "At our table at card shows, or at a meetup we arrange with you in the Ottawa area." as string | null,
  },

  nav: {
    primary: [
      { href: "/sell", label: "Sell us your cards" },
      { href: "/buy", label: "Buy from us" },
      { href: "/schedule", label: "Show schedule" },
      { href: "/guides", label: "Guides" },
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
    footer: [
      {
        heading: "Get started",
        links: [
          { href: "/sell", label: "Sell us your cards" },
          { href: "/buy", label: "Buy from us" },
          { href: "/schedule", label: "Show schedule" },
          { href: "/contact", label: "Contact us" },
        ],
      },
      {
        heading: "Guides",
        links: [
          { href: "/guides", label: "All guides" },
          { href: "/condition-guide", label: "Condition guide" },
          { href: "/guides/old-pokemon-cards", label: "Found old cards?" },
          { href: "/guides/where-to-sell-pokemon-cards", label: "Where to sell" },
        ],
      },
      {
        heading: "Good to know",
        links: [
          { href: "/about", label: "About PokeCap" },
          { href: "/faq", label: "Questions" },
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
     * The owner read both pages and asked for the note to come off. Set it back
     * to true while rewriting them; a lawyer's check is still a good idea.
     */
    draft: false as boolean,
    /** Date the policies were last changed, as YYYY-MM-DD. Update it whenever you edit them. */
    lastUpdated: "2026-12-17",
    /** The postal address of the business. The owner chose to leave it off the site. */
    businessAddress: null as string | null,
    /**
     * The law that governs your dealings. PokeCap is based in Ottawa.
     * Written to follow "These terms are governed by", so start it with "the laws of ...".
     */
    governingLaw: "the laws of the Province of Ontario and the federal laws of Canada that apply there" as string | null,
    /**
     * How long you keep what people send through the forms before deleting it.
     * It is used in the sentence "We keep what you send us for ...", and the
     * privacy page, the footer and the admin data page all follow it, so change
     * it here if you want a different period.
     */
    submissionRetention: "up to 2 years after our last contact with you, unless you ask us to delete it sooner" as string | null,
  },

  legalNotice:
    "PokeCap is an independent card buyer and vendor and is not affiliated with, sponsored or endorsed by Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company. Pokémon and all related names are trademarks of their respective owners.",
} as const;

export type SiteConfig = typeof siteConfig;
