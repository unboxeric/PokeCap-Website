import { siteConfig } from "@/config/site";
import { guidePath } from "./guides/registry";
import { link, list, p, steps, strong, type Block, type Line } from "./rich-text";

/**
 * The words of /buy: "Where to buy Pokémon cards in Ottawa".
 *
 * This page is NOT a shop and must never read like one. PokeCap sells cards
 * in person only, at its show table and at meetups arranged in the Ottawa
 * area (`inPerson` in src/config/site.ts). Nothing is listed, priced, ordered
 * or paid for on the website, and there is no "ask to buy" form: the only way
 * to get in touch is the ordinary contact page.
 *
 * Not confirmed by the owner yet, and so left out on purpose: what kinds of
 * cards are on the table, how people can pay, and whether trades are taken.
 * TODO(owner): once those are in src/config/site.ts, add them to "Buying from
 * PokeCap in person" below.
 *
 * The section about other places describes KINDS of place only. Do not add
 * the name of a shop, a marketplace or an app.
 */

const { location, inPerson } = siteConfig;

const SCHEDULE = "/schedule";
const CONTACT = "/contact";
const CONDITION = "/condition-guide";
const SHOW_TIPS = guidePath("card-show-tips");
const GRADED = guidePath("graded-pokemon-cards");
const FAKES = guidePath("spot-a-fake-pokemon-card");

export const buyMeta = {
  title: `Where to buy Pokémon cards in ${location.city}`,
  description: `Where to buy Pokémon cards in ${location.city}: local game stores, card shows, online, and in person from ${siteConfig.name} at shows and meetups. No online shop here.`,
  path: "/buy",
} as const;

export const buyHeading = buyMeta.title;

export const buyLede = `${siteConfig.name} sells Pokémon cards in person: at our table at card shows, and at meetups we arrange in ${inPerson.meetupArea}. Here is how that works, and the other kinds of place people buy cards.`;

/** "On this page". The ids match the sections in src/app/buy/page.tsx. */
export const buyToc = [
  { id: "from-us", title: `Buying from ${siteConfig.name} in person` },
  { id: "shows", title: "Find us at a show" },
  { id: "meetup", title: "Arrange a meetup" },
  { id: "other-places", title: "Other places people buy Pokémon cards" },
  { id: "before-you-buy", title: "Before you buy" },
] as const;

export const fromUs: readonly Block[] = [
  p(
    `${siteConfig.name} is based in ${location.city}, ${location.region}. We buy Pokémon cards and collections, and we sell cards too, face to face, in two ways:`,
  ),
  list(
    [strong("At our table at card shows. "), "Come and look through what we have brought."],
    [strong(`At a meetup in ${inPerson.meetupArea}. `), "We arrange a time and a place with you."],
  ),
  p(
    "Nothing is listed or priced on this website, and you cannot order or pay here. We do not have a shop you can walk into, so there are no opening hours and no address to visit.",
  ),
  p(
    "Looking for something in particular? ",
    link("Send us a message", CONTACT),
    " and tell us what you are after. We reply by email.",
  ),
];

/** Shown above the dates when there are some. */
export const showsIntro =
  "These are the next shows where we have a table. You can buy from us there, and bring any cards you would like an offer on.";

/** Shown instead of dates when the schedule is empty. */
export const showsEmpty: Line = [
  strong("No dates announced yet. "),
  "As soon as a table is booked, the date and the place go on the ",
  link("vending schedule", SCHEDULE),
  ". Until then, a meetup is the way to buy from us.",
];

export const showsNote =
  "Dates, hours and venues can change, sometimes at short notice, so look at the schedule again before you travel.";

export const meetup: readonly Block[] = [
  p(`Cannot get to a show? We also meet people in ${inPerson.meetupArea}. A meetup is arranged with us one to one:`),
  steps(
    ["Send us a message through the ", link("contact page", CONTACT), " and tell us what you are looking for."],
    ["We reply by email."],
    ["We agree a time and a place with you."],
  ),
  p(
    "Have cards to sell as well? Say so in your message, or ",
    link("tell us about them", "/sell"),
    " first, and we can look at them at the same meetup.",
  ),
];

export interface PlaceKind {
  id: string;
  title: string;
  body: string;
  /** Who or what this kind of place suits. Shown after "Good for:". */
  goodFor: string;
  /** An optional link to a guide with more on this kind of place. */
  more?: { label: string; href: string };
}

export const otherPlacesIntro =
  "We are one small vendor, and most people buy cards from several kinds of place. Each suits something different.";

/** Kinds of place only: never the name of a business. */
export const placeKinds: readonly PlaceKind[] = [
  {
    id: "game-stores",
    title: "Local game stores",
    body: "Hobby stores that sell sealed packs and boxes, and often single cards from a display case or binders. You can see a card before you pay, and the people behind the counter usually know the game.",
    goodFor: "seeing cards in person, asking questions, and meeting other players.",
  },
  {
    id: "retailers",
    title: "Large retailers",
    body: "Big-box, toy and department stores carry new sealed packs, tins and boxes when they have stock, which for popular sets is not always. They rarely sell single cards.",
    goodFor: "gifts, and opening packs from the newest sets.",
  },
  {
    id: "card-shows",
    title: "Card shows",
    body: "Many vendors in one room, with single cards, graded cards, sealed product and often older cards too. You can compare tables before you decide.",
    goodFor: "finding a particular card and seeing it in your hand first.",
    more: { label: "Your first card show: what to expect", href: SHOW_TIPS },
  },
  {
    id: "online",
    title: "Online stores and marketplaces",
    body: "The widest choice, and the easiest way to search for one exact card. You cannot handle the card, so you depend on the photos and the seller's description of its condition. Add shipping to the price, and remember that an order from outside Canada can bring exchange and import costs.",
    goodFor: "a specific card you cannot find locally.",
  },
  {
    id: "classifieds",
    title: "Local classifieds and community groups",
    body: "People selling their own cards and collections nearby, usually for pickup in person. There is no shop behind the sale, so check everything carefully and meet in a public place.",
    goodFor: "binders and mixed lots, if you know what you are looking at.",
  },
];

export const beforeYouBuyIntro = "Wherever you buy, a few checks save most regrets.";

export const beforeYouBuy: readonly Line[] = [
  [
    strong("Check the condition in your hand. "),
    "Look at the corners, edges and surface, front and back, under good light. Our ",
    link("condition guide", CONDITION),
    " shows what to look for. Online, ask for clear photos of both sides.",
  ],
  [
    strong("Look at the wrap on sealed product. "),
    "Where a product comes in a clear factory wrap, the wrap should be tight and unbroken. If it is loose, torn or looks re-sealed, ask about it or leave it.",
  ],
  [
    strong("Check a graded card's certification number. "),
    "The label on the case carries a number that you can look up on the grading company's own website, to see that it matches the card in the case. ",
    link("Graded Pokémon cards explained", GRADED),
    " shows how to read a label.",
  ],
  [
    strong("Be wary of a price that seems too good. "),
    "Counterfeit cards exist. If you are unsure, compare the card with one you know is real, or ask someone who handles cards often. ",
    link("How to spot a fake Pokémon card", FAKES),
    " lists what to compare.",
  ],
  [
    strong("Know what the card has been selling for. "),
    "Go by sales that have actually happened, not by asking prices, and decide your budget before you start.",
  ],
  [strong("Ask about returns before you pay. "), "Many sales between collectors, and at shows, are final."],
];

/** The closing panel: the way back to selling, which is what PokeCap is mostly here for. */
export const buySell = {
  id: "selling",
  heading: "Have cards to sell instead?",
  body: "We buy Pokémon cards and collections: single cards, sealed product, graded cards or a whole binder. Tell us what you have and we reply by email. Nothing is agreed until you say yes.",
} as const;
