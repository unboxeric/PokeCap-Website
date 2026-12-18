// TODO(owner): please read this guide and correct anything that does not match how you work.
import type { GuideTableData } from "@/components/guides/guide-table";
import { siteConfig } from "@/config/site";
import { link, list, p, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/japanese-pokemon-cards: "Japanese Pokémon cards explained".
 *
 * How to recognise a Japanese card, how its sets, numbers and rarity marks
 * work, why collectors like them, and what we ask about when someone wants to
 * sell them. General facts only: no prices, no "worth more than English"
 * claims, and no list of named cards.
 *
 * TODO(owner): the site does not yet say for certain that PokeCap buys
 * Japanese cards, so the closing panel says "send the form and we will tell
 * you", the same as the identify guide. If you do buy them, say so here.
 *
 * The title, description and dates are in ./registry.ts.
 */

const SELL = "/sell";
const CONTACT = "/contact";
const IDENTIFY = guidePath("identify-a-pokemon-card");
const FAKES = guidePath("spot-a-fake-pokemon-card");
const SEALED = guidePath("sealed-pokemon-product");
const CONDITION = "/condition-guide";

export const lede =
  "Pokémon began in Japan, and Japanese cards have their own sets, their own numbering and a loyal following among collectors everywhere. If some have turned up in a collection, this guide explains how to recognise them, how to read what is printed on them, and how to describe them.";

/** How a Japanese card differs from an English one, shown under "How Japanese cards are organised". */
export const differencesTable: GuideTableData = {
  caption: "Japanese and English cards compared",
  columns: ["What differs", "Japanese cards", "English cards"],
  rows: [
    ["Sets", "Japanese sets, often smaller, released in Japan first", "English sets, which often combine cards from more than one Japanese set"],
    ["Set marking on modern cards", "A short code of letters and numbers near the bottom", "A set symbol, and on newer cards a short code too"],
    ["Rarity on modern cards", "Letters, such as C, U, R, RR, SR or AR", "Mostly shapes: a circle, a diamond or a star"],
    ["Card number", "Counts within the Japanese set", "Counts within the English set, so it usually differs"],
  ],
};

export const sections: readonly ContentSection[] = [
  {
    id: "recognise",
    title: "How to recognise a Japanese card",
    blocks: [
      p("The quickest clue is the writing. Japanese uses three kinds of script, and a card will usually show at least two of them:"),
      list(
        [strong("Katakana, "), "angular characters used for most Pokémon names."],
        [strong("Hiragana, "), "rounder characters used in the attack and rule text."],
        [strong("Kanji, "), "more complex characters, mixed in with the other two."],
      ),
      p(
        "Cards are also printed in Korean and in Chinese, and they are easy to mix up with Japanese ones. Korean uses Hangul, which is built from small circles and straight lines grouped into blocks. Chinese cards use only the complex characters, with no rounder Japanese script in between. If you are unsure, say so and include a photo: that is perfectly good information.",
      ),
      p(
        "Turn the card over too. Japanese cards from the early years have a completely different back from English cards. On newer cards the backs look much more alike, so the front is the easier place to tell.",
      ),
    ],
  },
  {
    id: "organised",
    title: "How Japanese cards are organised",
    blocks: [
      p(
        "Japanese cards come out in their own sets, usually some weeks or months before the cards appear in English. A Japanese set is often smaller, and an English set frequently gathers cards from more than one Japanese set. So the same Pokémon can have a different set name and a different number in each language.",
      ),
    ],
  },
  {
    id: "reading",
    title: "Reading the set code, number and rarity",
    blocks: [
      p("On a modern Japanese card, the bottom corner holds most of what you need:"),
      list(
        [
          strong("The set code: "),
          "a few letters and numbers that name the set. It is the most useful thing to write down, because it is easy to type even if you cannot read the rest of the card.",
        ],
        [strong("The card number: "), "written like 012/078, counted within the Japanese set."],
        [
          strong("The rarity: "),
          "letters such as C for common, U for uncommon and R for rare, then higher ones such as RR, SR, AR or SAR on the special cards. On some older cards it is a shape instead.",
        ],
      ),
      p(
        "The earliest Japanese cards, from the late 1990s, carry no card number at all. They are identified by the Pokémon's name, the artwork and small details around the card, so a clear photo of the front and back matters even more.",
      ),
      p(
        "Do not try to match a Japanese card to an English set by its number. Write down what is printed on it instead: name if you can, set code, number and rarity. ",
        link("How to find a Pokémon card's set and number", IDENTIFY),
        " shows where those sit on an English card, for comparison.",
      ),
    ],
  },
  {
    id: "why",
    title: "Why collectors like them",
    blocks: [
      p("Collectors are drawn to Japanese cards for different reasons. The common ones:"),
      list(
        ["Some artwork, promotional cards and whole products only ever came out in Japan."],
        ["New sets arrive in Japan first, so Japanese cards are the first chance to own a new card."],
        ["Many collectors like the look and finish of Japanese printings, and the smaller, tidier sets."],
        ["Pokémon started there, and for many people the Japanese cards are the original versions."],
      ),
      p(
        "None of that makes every Japanese card valuable. Most Japanese cards are common cards, just as most English ones are. What makes a card wanted is the same in any language: which card it is, how rare it is, and its condition.",
      ),
    ],
  },
  {
    id: "fakes",
    title: "A word on fakes",
    blocks: [
      p(
        "Unfamiliar writing is not a sign that a card is fake. Real Japanese cards are official Pokémon cards, printed to the same standard as English ones. Fakes exist in Japanese as they do in English, though, and the same checks apply: sharp print, neat symbols, the right back and the right feel. ",
        link("How to spot a fake Pokémon card", FAKES),
        " goes through them.",
      ),
    ],
  },
];

/** The closing panel: Japanese cards and PokeCap. Promises nothing the config does not confirm. */
export const sell = {
  id: "selling",
  heading: "What we look at when you sell Japanese cards",
  blocks: [
    p(
      "Tell us what you have on the ",
      link("sell form", SELL),
      " and we will tell you whether it is something we can make an offer on. These are the things we look at, so they are the things worth including:",
    ),
    list(
      ["That the cards are Japanese, or that you are not sure which language they are in."],
      ["For your best cards, the set code, the card number and the rarity letters from the bottom corner."],
      [
        "Their condition, checked the same way as any card. The ",
        link("condition guide", CONDITION),
        " explains how.",
      ],
      ["Clear photos of the front and the back, shared through a link."],
      [
        "Anything sealed, such as Japanese packs or boxes, listed separately. ",
        link("What counts as sealed", SEALED),
        " explains why.",
      ],
    ),
    p(
      `You can also bring cards to our table at a show, or to a meetup we arrange in ${siteConfig.inPerson.meetupArea}. Questions first? `,
      link("Send us a message", CONTACT),
      ".",
    ),
  ] satisfies Block[],
} as const;

/** Every section in page order, for the "On this page" list. */
export const sectionOrder: readonly Pick<ContentSection, "id" | "title">[] = [
  ...sections,
  { id: sell.id, title: sell.heading },
];
