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

/** Alt text for a card photo: what it is, without describing the artwork at length. */
export function cardAlt(card: CardExample): string {
  return `${card.name}, ${card.setName} ${card.number} (${card.year})`;
}
