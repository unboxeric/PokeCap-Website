/**
 * Real cards shown on the home page as examples of what PokeCap likes to buy.
 *
 * These are photos of cards, not a stock list: nothing here is for sale
 * through the site and nothing carries a price. To add one, put an image in
 * public/cards/ (a card is about 734 by 1024 pixels) and add an entry below.
 *
 * The card images are (c) their owners (Pokémon / Nintendo / Creatures /
 * GAME FREAK). PokeCap is not affiliated with them; see siteConfig.legalNotice.
 * TODO(owner): swap these scans for your own photos of cards you have handled when you can.
 */
export interface CardExample {
  /** A short id, also used as the React key. */
  id: string;
  /** The card's name as printed. */
  name: string;
  /** The set it comes from. */
  setName: string;
  /** Collector number as printed, for example "199/165". */
  number: string;
  /** Year of the set. */
  year: number;
  /** Path under public/. */
  src: string;
  width: number;
  height: number;
  /** One or two words for what kind of card it is, shown as a small label. */
  kind: string;
  /** The card's print language. Leave it out for English. */
  language?: "English" | "Japanese" | "Chinese" | "Indonesian";
  /**
   * A short tag for the row of cards, such as "Promo" or "Mid-era". Leave it
   * out to use the language (for a non-English card) or `kind`.
   */
  badge?: string;
}

export const cardExamples: readonly CardExample[] = [
  {
    id: "charizard-ex-151",
    name: "Charizard ex",
    setName: "Scarlet & Violet 151",
    number: "199/165",
    year: 2023,
    src: "/cards/charizard-ex-151.webp",
    width: 733,
    height: 1024,
    kind: "Special illustration rare",
  },
  {
    id: "umbreon-vmax-evolving-skies",
    name: "Umbreon VMAX",
    setName: "Evolving Skies",
    number: "215/203",
    year: 2021,
    src: "/cards/umbreon-vmax-evolving-skies.webp",
    width: 734,
    height: 1024,
    kind: "Alternate art",
  },
  {
    id: "gengar-ex-firered-leafgreen",
    name: "Gengar ex",
    setName: "EX FireRed & LeafGreen",
    number: "108/112",
    year: 2004,
    src: "/cards/gengar-ex-firered-leafgreen.webp",
    width: 734,
    height: 1024,
    kind: "Vintage ex",
  },
  {
    id: "rayquaza-gold-star",
    name: "Rayquaza Gold Star",
    setName: "EX Deoxys",
    number: "107/107",
    year: 2005,
    src: "/cards/rayquaza-gold-star.webp",
    width: 600,
    height: 825,
    kind: "Gold Star",
  },
  {
    id: "regice-gold-star",
    name: "Regice Gold Star",
    setName: "EX Legend Maker",
    number: "90/92",
    year: 2006,
    src: "/cards/regice-gold-star.webp",
    width: 600,
    height: 825,
    kind: "Gold Star",
  },
] as const;

/**
 * More example cards, added for variety next to the owner's five: an old
 * promo, a Japanese and a Chinese print, and a mid-era full art. Same rules:
 * examples of cards we like to see, never stock, never a price.
 *
 * The names are the English names; the Japanese and Chinese cards print their
 * names in their own language. Set names for those are the English set names.
 */
export const moreCardExamples: readonly CardExample[] = [
  {
    id: "dragonite-promo-wizards",
    name: "Dragonite",
    setName: "Wizards Black Star Promos",
    number: "5",
    year: 1999,
    src: "/cards/dragonite-promo-wizards.webp",
    width: 600,
    height: 825,
    kind: "Black Star promo",
    badge: "Old promo",
  },
  {
    id: "radiant-alakazam-japanese",
    name: "Radiant Alakazam",
    setName: "Incandescent Arcana",
    number: "031/068",
    year: 2022,
    src: "/cards/radiant-alakazam-japanese.webp",
    width: 600,
    height: 825,
    kind: "Radiant",
    language: "Japanese",
  },
  {
    id: "latias-ex-chinese-paradise-dragona",
    name: "Latias ex",
    setName: "Paradise Dragona",
    number: "019/064",
    // The Traditional Chinese print (set code sv7a F) is marked (c)2024.
    year: 2024,
    src: "/cards/latias-ex-chinese-paradise-dragona.webp",
    width: 600,
    height: 825,
    kind: "Double rare ex",
    language: "Chinese",
  },
  {
    id: "black-kyurem-ex-legendary-treasures",
    name: "Black Kyurem-EX",
    setName: "Legendary Treasures",
    number: "100/113",
    year: 2013,
    src: "/cards/black-kyurem-ex-legendary-treasures.webp",
    width: 734,
    height: 1024,
    kind: "Full art",
    badge: "Mid-era",
  },
  {
    id: "milotic-ex-indonesian-surging-sparks",
    name: "Milotic ex",
    setName: "Surging Sparks",
    number: "229/182",
    year: 2024,
    src: "/cards/milotic-ex-indonesian-surging-sparks.webp",
    width: 600,
    height: 825,
    kind: "Special art rare",
    // Printed in Indonesian: the attack text and the set code say so.
    language: "Indonesian",
  },
  {
    id: "cufant-shrouded-fable",
    name: "Cufant",
    setName: "Shrouded Fable",
    number: "076/064",
    year: 2024,
    src: "/cards/cufant-shrouded-fable.webp",
    width: 600,
    height: 825,
    kind: "Illustration rare",
    badge: "Niche favourite",
  },
  {
    id: "chansey-base-set-1st-edition",
    name: "Chansey",
    setName: "Base Set",
    number: "3/102",
    year: 1999,
    src: "/cards/chansey-base-set.webp",
    width: 600,
    height: 825,
    // The scan shows the 1st Edition stamp and (c)1999 Wizards of the Coast.
    kind: "1st Edition holo",
    badge: "Base Set",
  },
  {
    id: "erikas-invitation-151",
    name: "Erika's Invitation",
    setName: "Scarlet & Violet 151",
    number: "203/165",
    year: 2023,
    src: "/cards/erikas-invitation-151.webp",
    width: 600,
    height: 825,
    kind: "Full art trainer",
    badge: "Trainer",
  },
  {
    id: "lugia-aquapolis",
    name: "Lugia",
    setName: "Aquapolis",
    number: "149/147",
    // Aquapolis came out in January 2003; the card is marked (c)2002.
    year: 2003,
    src: "/cards/lugia-aquapolis.webp",
    width: 600,
    height: 825,
    kind: "e-Card secret rare",
    badge: "e-Card era",
  },
] as const;

/**
 * Every example card, in the order the home and about pages show them: the
 * owner's five and the extra variety taken in turn, so the first few cards
 * on screen already mix eras and languages.
 */
export const allCardExamples: readonly CardExample[] = [
  ...cardExamples.flatMap((card, index) => {
    const extra = moreCardExamples[index];
    return extra ? [card, extra] : [card];
  }),
  // Any extras beyond the owner's five go at the end.
  ...moreCardExamples.slice(cardExamples.length),
];

/** The small label shown with a card: its language if it is not English, otherwise its badge or kind. */
export function cardBadge(card: CardExample): string {
  if (card.language && card.language !== "English") return card.language;
  return card.badge ?? card.kind;
}

/** Alt text for a card photo: what it is, without describing the artwork at length. */
export function cardAlt(card: CardExample): string {
  const base = `${card.name}, ${card.setName} ${card.number} (${card.year})`;
  return card.language && card.language !== "English" ? `${base}, ${card.language} card` : base;
}
