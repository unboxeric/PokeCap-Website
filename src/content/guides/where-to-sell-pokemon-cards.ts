// TODO(owner): please read this guide and correct anything that does not match how you work.
import type { GuideTableData } from "@/components/guides/guide-table";
import { link, list, p, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/where-to-sell-pokemon-cards: "Where to sell Pokémon cards".
 *
 * An honest comparison of the kinds of place people sell cards. It names no
 * shop, marketplace or app, gives no prices, fees or percentages, and says
 * plainly that a buyer who resells (PokeCap included) pays less than a
 * collector would. "Ottawa" stays out of the title and the main heading on
 * purpose: /sell is the page about selling in Ottawa.
 *
 * The title, description and dates are in ./registry.ts.
 */

const CONDITION = "/condition-guide";
const SHOW_TIPS = guidePath("card-show-tips");
const VALUABLE = guidePath("valuable-pokemon-cards");
const IDENTIFY = guidePath("identify-a-pokemon-card");
const STORE = guidePath("store-and-ship-pokemon-cards");

export const lede =
  "There are five main ways to sell Pokémon cards. Each one trades the same two things against each other: how much of your time it takes, and how much of what the cards sell for ends up with you.";

/** The five ways side by side, shown under "The short answer". */
export const optionsTable: GuideTableData = {
  caption: "The five ways to sell, compared",
  columns: ["Way to sell", "Your time", "What you get", "Good for"],
  rows: [
    ["A card buyer", "Least", "One offer, below what collectors pay", "A whole collection, or a quick and simple sale"],
    ["A card show", "An afternoon", "Offers from several vendors on one day", "Comparing offers face to face"],
    [
      "A local game store",
      "Little",
      "An offer in cash or store credit",
      "Cards the store needs, or swapping for other cards",
    ],
    [
      "Online, yourself",
      "Most",
      "Closest to what collectors pay, less fees and postage",
      "A few cards that are in demand",
    ],
    [
      "Classifieds and groups",
      "Varies",
      "Whatever you agree, usually with no fees",
      "Selling nearby, lots and binders included",
    ],
  ],
};

export const sections: readonly ContentSection[] = [
  {
    id: "short-answer",
    title: "The short answer",
    blocks: [
      p(
        "Anyone who buys cards in order to sell them again (a card buyer, a store, a vendor at a show) pays less than a collector would pay for the same card. They have to cover their time and their costs, and carry the risk that a card sits unsold. In return, you get one conversation and the job is done.",
      ),
      p(
        "Selling straight to collectors can bring more for each card, but then the work is yours: photos, descriptions, questions, packing, posting, and sorting out anything that goes wrong.",
      ),
      p("Neither is the right answer for everyone. It depends on what you have and how much time you want to spend."),
    ],
  },
  {
    id: "card-buyer",
    title: "Selling to a card buyer",
    blocks: [
      p(
        "A card buyer is a person or small business that buys cards and collections to resell. You describe what you have, usually with photos, and the buyer comes back with an offer. You say yes or no.",
      ),
      list(
        [
          strong("What is good about it: "),
          "it is quick, you deal with one person, and many buyers will look at a whole collection, so you are not left with the cards that are hard to sell one at a time.",
        ],
        [
          strong("What it costs you: "),
          "the offer will be below what the cards would sell for individually, for the reason above.",
        ],
        [
          strong("What to look for: "),
          "a buyer who tells you what the offer is based on, leaves you free to say no, and does not ask you to post anything before terms are agreed.",
        ],
      ),
    ],
  },
  {
    id: "card-show",
    title: "Selling at a card show",
    blocks: [
      p(
        "A card show is a room of vendors at tables, and many of them buy as well as sell. The advantage is that you can show the same cards to more than one vendor on the same day and compare what they say, with the cards in front of you both.",
      ),
      p(
        "The cost is the trip, and sometimes an entry fee. Shows can be busy, and a vendor with a line of customers cannot give a large collection much time, so bring your best cards and a description of the rest.",
      ),
      p("New to shows? ", link("Your first card show", SHOW_TIPS), " explains how selling at a table works."),
    ],
  },
  {
    id: "game-store",
    title: "Selling to a local game store",
    blocks: [
      p(
        "Many stores that sell single cards also buy them. A store buys what it can sell to its own customers, so it may want some of your cards and not others, and may pass on common cards it already has plenty of.",
      ),
      p(
        "Stores often offer store credit as well as cash, and the credit offer is often the higher of the two. That is useful if you still collect or play, and not much use if you do not.",
      ),
      p(
        "Every store has its own way of buying. Some only buy on certain days or ask you to book a time, so check before you carry a collection in.",
      ),
    ],
  },
  {
    id: "online",
    title: "Selling online yourself",
    blocks: [
      p(
        "Online marketplaces and auction sites put your card in front of the most collectors, so for a card that is in demand this is usually how you get closest to what collectors are paying.",
      ),
      p("It is also the most work. For every card you will need to:"),
      list(
        ["photograph it clearly, front and back;"],
        ["describe its condition accurately (the ", link("condition guide", CONDITION), " helps);"],
        ["answer questions and wait for a buyer;"],
        ["pack it properly and post it (see ", link("how to store, pack and ship cards", STORE), ");"],
        ["pay the site's selling fees and any payment fees, and sort out postage;"],
        ["deal with a return or a dispute if the buyer is unhappy."],
      ),
      p(
        "That effort makes sense for a few good cards. It rarely makes sense for hundreds of common ones. When you look up what a card is going for, go by listings that have actually sold, not by asking prices.",
      ),
    ],
  },
  {
    id: "classifieds",
    title: "Local classifieds and community groups",
    blocks: [
      p(
        "Local classified sites and buy, sell and trade groups let you sell to people nearby, in person, usually with no selling fees and no postage. They suit lots and binders as well as single cards.",
      ),
      p(
        "Expect haggling and the occasional no-show. Each group has its own rules about how to post, so read them first. And take the usual care when meeting someone you do not know:",
      ),
      list(
        ["meet in a public place, in daylight, and bring someone with you if you can;"],
        ["bring only the cards you have agreed to sell;"],
        ["make sure you have been paid before you hand the cards over."],
      ),
    ],
  },
  {
    id: "which",
    title: "Which suits you",
    blocks: [
      list(
        [
          strong("“I just want it dealt with.” "),
          "Ask a card buyer, or take the cards to a show. One conversation, one offer.",
        ],
        [
          strong("“I have a few cards I know are good, and I have time.” "),
          "Sell those online yourself, or get an offer first so you have something to compare against.",
        ],
        [
          strong("“I have a big mixed collection.” "),
          "Sell it as one lot, or pull out the best cards to sell separately and sell the rest together.",
        ],
        [strong("“I still collect.” "), "Ask a game store about store credit, or ask vendors at a show about trades."],
      ),
      p(
        "Whichever you choose, it is fine to get more than one offer, and it helps to know roughly what you have before you start. These guides cover that: ",
        link("which cards are worth a closer look", VALUABLE),
        ", ",
        link("how to find a card's set and number", IDENTIFY),
        " and the ",
        link("condition guide", CONDITION),
        ".",
      ),
    ],
  },
];

/** The closing panel: where PokeCap fits. Only confirmed facts (see src/config/site.ts). */
export const sell = {
  id: "pokecap",
  heading: "Selling to PokeCap",
  blocks: [
    p(
      "PokeCap is the first kind on this page: a card buyer. We buy Pokémon cards and collections, and we also sell cards in person. So, like any buyer who sells cards on, we offer less than a collector would pay for the same card.",
    ),
    p(
      "There are three ways to sell to us: send the form on this site and we reply by email, bring your cards to our table at a card show, or arrange a meetup with us in the Ottawa area. Whichever you pick, nothing is agreed until you say yes.",
    ),
  ] satisfies Block[],
} as const;
