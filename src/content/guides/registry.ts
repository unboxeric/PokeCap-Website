/**
 * The list of guides. One entry per guide page under /guides.
 *
 * The guides hub, the sitemap, the footer and each guide's own metadata all
 * read from here, so a title or a date is changed in exactly one place.
 * The words of each guide live beside this file, one file per guide.
 *
 * Dates are real: `published` is the day the guide first went up and
 * `updated` the day its words last changed. Change `updated` when you edit one.
 */
export type GuideGroup = "before-you-sell" | "know-your-cards" | "looking-after-cards";

export interface GuideEntry {
  slug: string;
  /** Browser-tab and search title, without the site name. Keep it under 50 characters. */
  title: string;
  /** The page's main heading. */
  heading: string;
  /** Search-result description, at most about 155 characters. */
  description: string;
  /** One line for the guides hub. */
  summary: string;
  group: GuideGroup;
  /** YYYY-MM-DD */
  published: string;
  /** YYYY-MM-DD */
  updated: string;
}

export const guideGroups: Record<GuideGroup, string> = {
  "before-you-sell": "Before you sell",
  "know-your-cards": "Know your cards",
  "looking-after-cards": "Looking after cards",
};

export const guides: readonly GuideEntry[] = [
  {
    slug: "old-pokemon-cards",
    title: "Found old Pokémon cards? What to do next",
    heading: "Found your old Pokémon cards? Start here",
    description:
      "Found a childhood Pokémon collection? How to handle it, sort it, spot the cards worth a closer look, and decide whether to keep, grade or sell.",
    summary: "A childhood binder has turned up. What to do first, and what not to do.",
    group: "before-you-sell",
    published: "2026-12-15",
    updated: "2026-12-15",
  },
  {
    slug: "where-to-sell-pokemon-cards",
    title: "Where to sell Pokémon cards: your options",
    heading: "Where to sell Pokémon cards",
    description:
      "The main ways to sell Pokémon cards compared: a card buyer, a local game store, a card show, online marketplaces and local classifieds.",
    summary: "The main ways to sell, compared honestly: time against price.",
    group: "before-you-sell",
    published: "2026-12-15",
    updated: "2026-12-15",
  },
  {
    slug: "card-show-tips",
    title: "Your first card show: what to expect",
    heading: "Your first card show: buying and selling at a table",
    description:
      "What happens at a card show, how buying from a vendor works, how to get an offer on your cards at a table, and what to bring with you.",
    summary: "What a card show is like, and how buying and selling at a table works.",
    group: "before-you-sell",
    published: "2026-12-15",
    updated: "2026-12-15",
  },
  {
    slug: "valuable-pokemon-cards",
    title: "Are my Pokémon cards worth anything?",
    heading: "Which Pokémon cards are worth a closer look",
    description:
      "How to tell which Pokémon cards in a collection matter: rarity symbols, holo patterns, first edition stamps, card numbers, age and condition.",
    summary: "The clues printed on a card that tell you whether it deserves a closer look.",
    group: "know-your-cards",
    published: "2026-12-15",
    updated: "2026-12-15",
  },
  {
    slug: "identify-a-pokemon-card",
    title: "How to find a Pokémon card's set and number",
    heading: "How to find a Pokémon card's set and number",
    description:
      "Where to find the set symbol, card number, rarity mark and year on a Pokémon card, and how to describe a card so a buyer knows which one it is.",
    summary: "Where the set, number and rarity are printed, and how to write a card down.",
    group: "know-your-cards",
    published: "2026-12-15",
    updated: "2026-12-15",
  },
  {
    slug: "graded-pokemon-cards",
    title: "Graded Pokémon cards explained",
    heading: "Graded Pokémon cards explained",
    description:
      "What a graded Pokémon card is, how to read a slab label, what the grade numbers mean, and whether grading before you sell is worth it.",
    summary: "What a slab is, how to read its label, and whether to grade before selling.",
    group: "know-your-cards",
    published: "2026-12-15",
    updated: "2026-12-15",
  },
  {
    slug: "spot-a-fake-pokemon-card",
    title: "How to spot a fake Pokémon card",
    heading: "How to spot a fake Pokémon card",
    description:
      "Simple checks for a fake Pokémon card: print and lettering, the back, card stock, holo foil and energy symbols, all without harming the card.",
    summary: "What to compare against a real card, and the tests not to try.",
    group: "know-your-cards",
    published: "2026-12-16",
    updated: "2026-12-16",
  },
  {
    slug: "japanese-pokemon-cards",
    title: "Japanese Pokémon cards explained",
    heading: "Japanese Pokémon cards explained",
    description:
      "How to recognise a Japanese Pokémon card, read its set code, number and rarity letters, and describe it, plus why collectors like them.",
    summary: "Recognising Japanese cards and reading their set codes and rarity letters.",
    group: "know-your-cards",
    published: "2026-12-16",
    updated: "2026-12-16",
  },
  {
    slug: "sealed-pokemon-product",
    title: "Sealed Pokémon product: what counts as sealed",
    heading: "Sealed Pokémon product: what counts as sealed",
    description:
      "Booster packs, booster boxes, Elite Trainer Boxes and tins: what counts as sealed, signs of resealing, and how to photograph sealed product to sell.",
    summary: "Packs, boxes and tins: what sealed means, resealing, and taking good photos.",
    group: "know-your-cards",
    published: "2026-12-16",
    updated: "2026-12-17",
  },
  {
    slug: "store-and-ship-pokemon-cards",
    title: "How to store, pack and ship Pokémon cards",
    heading: "How to store, pack and ship Pokémon cards",
    description:
      "How to keep Pokémon cards safe: sleeves, toploaders and binders, packing a card for the post, and bringing a collection to a show or meetup.",
    summary: "Sleeves, toploaders and binders, and packing cards so they arrive as they left.",
    group: "looking-after-cards",
    published: "2026-12-15",
    updated: "2026-12-15",
  },
] as const;

export function guidePath(slug: string): string {
  return `/guides/${slug}`;
}

/** The entry for a guide. Throws on an unknown slug, so a typo fails the build instead of shipping. */
export function guide(slug: string): GuideEntry {
  const entry = guides.find((item) => item.slug === slug);
  if (!entry) throw new Error(`Unknown guide: ${slug}`);
  return entry;
}

/** The guides of one group, in the order listed above. */
export function guidesIn(group: GuideGroup): GuideEntry[] {
  return guides.filter((entry) => entry.group === group);
}
