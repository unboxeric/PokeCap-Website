import type { CardArtData } from "@/lib/cards/types";

/**
 * A few cards drawn as decoration on the home page and elsewhere.
 * They are illustrations of the KIND of thing PokeCap buys and sells, not a
 * stock list: nothing here is for sale through the site. Single cards with a
 * `photo` show a real card photo (an example, never stock); the rest are drawn by <CardArt>.
 */
export const showcaseCards: CardArtData[] = [
  // Six singles, each a different Pokémon from the owner's five in
  // src/data/card-examples.ts and from each other: old promos, vintage,
  // e-Card, a Hidden Fates GX, and Japanese and Chinese prints.
  {
    name: "Starmie GX",
    category: "singles",
    element: "water",
    setName: "Hidden Fates",
    cardNumber: "14/68",
    photo: "/cards/starmie-gx-hidden-fates.webp",
  },
  {
    name: "Jirachi",
    category: "singles",
    element: "psychic",
    setName: "Nintendo Black Star Promos",
    cardNumber: "021",
    photo: "/cards/jirachi-promo-nintendo.webp",
  },
  {
    name: "Darkrai (Japanese)",
    category: "singles",
    element: "darkness",
    setName: "Space Juggler",
    cardNumber: "045/067",
    photo: "/cards/darkrai-japanese-space-juggler.webp",
  },
  {
    name: "Shining Gyarados",
    category: "singles",
    element: "water",
    setName: "Neo Revelation",
    cardNumber: "65/64",
    photo: "/cards/shining-gyarados-neo-revelation.webp",
  },
  {
    name: "Cynthia's Garchomp ex (Chinese)",
    category: "singles",
    element: "fighting",
    setName: "Heat Wave Arena",
    cardNumber: "044/063",
    photo: "/cards/cynthias-garchomp-ex-chinese.webp",
  },
  {
    name: "Aerodactyl",
    category: "singles",
    element: "fighting",
    setName: "Skyridge",
    cardNumber: "1/144",
    photo: "/cards/aerodactyl-skyridge.webp",
  },
  {
    name: "Prismatic Evolutions Elite Trainer Box",
    category: "sealed",
    element: "psychic",
    setName: "Prismatic Evolutions",
  },
  { name: "Surging Sparks Booster Box", category: "sealed", element: "lightning", setName: "Surging Sparks" },
  {
    name: "Blastoise",
    category: "graded",
    element: "water",
    setName: "Base Set",
    cardNumber: "2/102",
    gradingCompany: "PSA",
    grade: 10,
  },
  { name: "Soft sleeves, pack of 100", category: "accessories", element: "water" },
];
