// TODO(owner): please read this guide and correct anything that does not match how you work.
// It describes card shows in general. If you would like it to say how PokeCap's own table works
// (how you pay, whether you take trades, what you bring), add those facts to src/config/site.ts first.
import { link, list, p, steps, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/card-show-tips: "Your first card show: buying and selling at a table".
 *
 * Everything in the first four sections is about card shows and vendors in
 * general, with "many", "some" and "usually" where shows differ. Nothing here
 * describes PokeCap's own habits. The closing panel says only what
 * src/config/site.ts confirms: PokeCap buys and sells at its show table, and
 * its dates are on /schedule.
 *
 * The title, description and dates are in ./registry.ts.
 */

const CONDITION = "/condition-guide";
const SCHEDULE = "/schedule";
const SELL = "/sell";
const GRADED = guidePath("graded-pokemon-cards");
const STORE = guidePath("store-and-ship-pokemon-cards");
const VALUABLE = guidePath("valuable-pokemon-cards");

export const lede =
  "A card show is a room full of tables, each run by a vendor with cards to sell. Here is what to expect on a first visit, whether you are coming to buy, to sell, or only to look.";

export const sections: readonly ContentSection[] = [
  {
    id: "what",
    title: "What a card show is",
    blocks: [
      p(
        "An organiser rents a hall for a day or a weekend, and vendors rent tables in it. Each vendor lays out what they have: better cards in glass display cases, others in binders and boxes you can look through, and sometimes sealed packs and boxes.",
      ),
      p(
        "Shows come in all sizes, from a dozen tables to several hundred. Many cover sports cards and other trading card games as well as Pokémon. Some charge a small entry fee at the door and some are free.",
      ),
      p(
        "The organiser's own page is the place to check the hours, the entry fee and the parking. Details change, so look again on the day.",
      ),
    ],
  },
  {
    id: "buying",
    title: "Buying at a show",
    blocks: [
      list(
        [
          strong("Walk the whole room first. "),
          "The same card may be on several tables, in different conditions and at different prices.",
        ],
        [
          strong("Ask before you touch. "),
          "Binders and boxes on the table are usually there to be looked through, but ask first. For a card in a case, ask to see it and the vendor will take it out.",
        ],
        [
          strong("Ask the price. "),
          "Some cards carry a price sticker and many do not. Asking is normal, and nobody expects you to buy because you asked.",
        ],
        [
          strong("Look at the card properly. "),
          "Hold it by the edges and tilt it under the light, front and back. The ",
          link("condition guide", CONDITION),
          " shows what to look for.",
        ],
        [
          strong("Read the label on a graded card. "),
          "It names the grading company, the card and the grade. ",
          link("Graded Pokémon cards explained", GRADED),
          " shows how to read one.",
        ],
        [
          strong("It is fine to ask about the price. "),
          "Asking politely whether there is any room on it, above all when you are buying several cards from one table, is an ordinary part of a show. So is hearing “no”.",
        ],
        [
          strong("Ask how you can pay. "),
          "Cash is accepted nearly everywhere, and what else a vendor takes differs from table to table.",
        ],
        [
          strong("Treat a purchase as final. "),
          "Returns are not usual at shows. If that matters for a card, ask the vendor before you pay.",
        ],
      ),
    ],
  },
  {
    id: "selling",
    title: "Selling at a show",
    blocks: [
      p(
        "Many vendors buy as well as sell. Some put up a sign that says so, and with the others you can simply ask, “Are you buying today?”",
      ),
      steps(
        [
          strong("Pick your moment. "),
          "A vendor who is serving customers cannot look at your cards properly. Come back when the table is quiet.",
        ],
        [
          strong("Hand over what you would like an offer on. "),
          "Cards that are sorted, with the best ones together, are quicker to look through than a loose pile.",
        ],
        [
          strong("The vendor looks through them. "),
          "They check which cards they are and what condition they are in, and may look up what the cards have been selling for lately.",
        ],
        [
          strong("They make an offer. "),
          "It may be a figure for each card, or one figure for the lot. It will be below the price the vendor would sell the cards for, because the vendor has to sell them again.",
        ],
        [
          strong("You decide. "),
          "You can accept, say no, or say you would like to think about it. If you want to try other tables first, ask whether the offer will still stand later.",
        ],
      ),
      p(
        "Some vendors will also trade: your cards towards something on their table. It differs from vendor to vendor, so ask.",
      ),
      p(
        "A table at a busy show is not the place to go through thousands of cards. For a large collection, bring the best cards and some photos of the rest, or contact the vendor before the show.",
      ),
      p(
        "It helps to know roughly what you have before you go. ",
        link("Which Pokémon cards are worth a closer look", VALUABLE),
        " is the place to start.",
      ),
    ],
  },
  {
    id: "bring",
    title: "What to bring",
    blocks: [
      list(
        [
          strong("Your cards, protected. "),
          "In sleeves, toploaders or a binder, inside a bag that closes. ",
          link("How to store, pack and ship cards", STORE),
          " covers carrying a collection.",
        ],
        [strong("A list, or photos on your phone, "), "of anything you could not bring."],
        [strong("Some cash, "), "including smaller bills, for entry and for tables that take nothing else."],
        [strong("A charged phone, "), "for looking cards up."],
        [strong("A short list of what you are looking for, "), "and a budget you decided on before you walked in."],
        [strong("Time. "), "A show is easier to enjoy when you are not in a hurry."],
      ),
      p("Keep your bag closed and with you, and never leave cards unattended on a table."),
    ],
  },
];

/** The closing panel: PokeCap's own table. Only confirmed facts (see src/config/site.ts). */
export const sell = {
  id: "our-table",
  heading: "Come and find our table",
  blocks: [
    p(
      "PokeCap buys and sells Pokémon cards at its table at card shows. The ",
      link("vending schedule", SCHEDULE),
      " lists the shows where we have a table next. If it is empty, no dates have been announced yet. Dates, hours and venues can change, so look at it again before you travel.",
    ),
    p(
      "Bring any cards you would like an offer on. If you are bringing more than a handful, it helps to ",
      link("send the form", SELL),
      " first, so we know what is coming.",
    ),
  ] satisfies Block[],
} as const;
