import type { CardArtData } from "@/lib/cards/types";

/**
 * A few cards drawn as decoration on the home page and elsewhere.
 * They are illustrations of the KIND of thing PokeCap buys and sells, not a
 * stock list: nothing here is for sale through the site. Single cards with a
 * `photo` show a real card photo (an example, never stock); the rest are drawn by <CardArt>.
 */
export const showcaseCards: CardArtData[] = [
  {
    name: "Charizard ex",
    category: "singles",
    element: "fire",
    setName: "Obsidian Flames",
    cardNumber: "223/197",
    photo: "/cards/charizard-ex-obsidian-flames.webp",
  },
  {
    name: "Pikachu ex",
    category: "singles",
    element: "lightning",
    setName: "Surging Sparks",
    cardNumber: "238/191",
    photo: "/cards/pikachu-ex-surging-sparks.webp",
  },
  {
    name: "Umbreon VMAX",
    category: "singles",
    element: "darkness",
    setName: "Evolving Skies",
    cardNumber: "215/203",
    photo: "/cards/umbreon-vmax-evolving-skies.webp",
  },
  {
    name: "Mew ex",
    category: "singles",
    element: "psychic",
    setName: "Scarlet & Violet 151",
    cardNumber: "205/165",
    photo: "/cards/mew-ex-151.webp",
  },
  {
    name: "Rayquaza VMAX",
    category: "singles",
    element: "dragon",
    setName: "Evolving Skies",
    cardNumber: "218/203",
    photo: "/cards/rayquaza-vmax-evolving-skies.webp",
  },
  {
    name: "Lugia V",
    category: "singles",
    element: "colorless",
    setName: "Silver Tempest",
    cardNumber: "186/195",
    photo: "/cards/lugia-v-silver-tempest.webp",
  },
  {
    name: "Prismatic Evolutions Elite Trainer Box",
    category: "sealed",
    element: "psychic",
    setName: "Prismatic Evolutions",
  },
  { name: "Surging Sparks Booster Box", category: "sealed", element: "lightning", setName: "Surging Sparks" },
  {
    name: "Charizard ex",
    category: "graded",
    element: "fire",
    setName: "Scarlet & Violet 151",
    cardNumber: "199/165",
    gradingCompany: "PSA",
    grade: 10,
  },
  { name: "Soft sleeves, pack of 100", category: "accessories", element: "water" },
];
