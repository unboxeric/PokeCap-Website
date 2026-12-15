// TODO(owner): please read this guide and correct anything that does not match how you work.
import type { GuideTableData } from "@/components/guides/guide-table";
import { link, list, p, steps, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/old-pokemon-cards: "Found your old Pokémon cards? Start here".
 *
 * Written for someone who has just found a childhood collection and does not
 * know the hobby. The card facts here are the stable, widely known ones, and
 * where a detail changes from one era or language to another the text says so
 * instead of giving one rule. It names no prices and promises nothing on
 * PokeCap's behalf beyond what src/config/site.ts confirms.
 *
 * The title, description and dates are in ./registry.ts.
 */

const CONDITION = "/condition-guide";
const VALUABLE = guidePath("valuable-pokemon-cards");
const IDENTIFY = guidePath("identify-a-pokemon-card");
const GRADED = guidePath("graded-pokemon-cards");
const STORE = guidePath("store-and-ship-pokemon-cards");
const WHERE_TO_SELL = guidePath("where-to-sell-pokemon-cards");

export const lede =
  "A binder or a shoebox of Pokémon cards has turned up in a cupboard. Before you do anything else with it, here is how to keep the cards safe, get a rough picture of what is there, and decide what to do next.";

export const sections: readonly ContentSection[] = [
  {
    id: "first",
    title: "First, do no harm",
    blocks: [
      p(
        "A card's condition is a large part of what makes it wanted, and damage cannot be undone. The easiest damage to avoid is the kind that happens after a collection is found, usually while someone is trying to tidy it up.",
      ),
      list(
        [
          strong("Do not clean the cards. "),
          "No water, wipes, erasers or polish. Rubbing a card can scratch it or lift the print, and a card that has been cleaned is not a better card.",
        ],
        [
          strong("Take off rubber bands, and do not put new ones on. "),
          "They dent the edges, and old rubber can stick to the card it touches. If a band has stuck, leave it alone.",
        ],
        [strong("No tape, glue, staples, paper clips or sticky notes. "), "Nothing should be fixed to a card."],
        [
          strong("Do not try to flatten a bent or creased card. "),
          "Pressing it under books or warming it will not take a crease out, and can make things worse.",
        ],
        [
          strong("Leave cards in the pockets or sleeves they are in. "),
          "If a card seems stuck to its binder pocket, leave it there instead of peeling it out.",
        ],
        [
          strong("Hold a card by its edges, with clean, dry hands. "),
          "Work on a clean, dry table, away from food and drinks.",
        ],
        [
          strong("Keep everything somewhere dry and out of the sun. "),
          "Damp makes cards warp, and sunlight fades them.",
        ],
        [
          strong("Do not open anything that is still sealed. "),
          "An unopened pack or box is a different thing from loose cards, and opening it cannot be undone.",
        ],
      ),
      p("And do not throw anything away yet, including the tins, boxes and binders the cards came in."),
    ],
  },
  {
    id: "sort",
    title: "Sort it in half an hour",
    blocks: [
      p(
        "You are not making a catalogue. The aim is a rough picture: about how many cards there are, and which few deserve a second look.",
      ),
      steps(
        [
          strong("Get a rough count. "),
          "Count one stack of fifty, then make the other stacks the same height. Close is good enough.",
        ],
        [
          strong("Set aside what is not a loose Pokémon card. "),
          "Sealed packs, cards from other games, coins and rule books each get their own pile.",
        ],
        [
          strong("Pull out the Energy cards. "),
          "A basic Energy card shows one large symbol and very little else. They are the most common cards there are.",
        ],
        [
          strong("Pull out anything shiny or unusual. "),
          "A picture that glints when you tilt the card, a card that shines all over, a card whose picture fills the whole front, a stamp, or writing in another language. This is your closer-look pile.",
        ],
        [
          strong("Leave the rest together. "),
          "If the collection is already in binder pages, leave it in them. Cards with the same design and the same small symbol usually come from the same set, so keeping them together saves time later.",
        ],
        [
          strong("Take a few photos. "),
          "Open binder pages, the stacks, and the front and back of each card in the closer-look pile, in daylight near a window.",
        ],
      ),
      p(
        "If you have soft card sleeves, put the closer-look cards into them. If you do not, they are fine where they are for now. Our guide to ",
        link("storing and shipping cards", STORE),
        " covers sleeves, toploaders and binders.",
      ),
    ],
  },
  {
    id: "closer-look",
    title: "Cards worth a closer look",
    blocks: [
      p(
        "A few things printed on a card suggest it deserves a second look. None of them proves anything by itself, and a card can have all of them and still be an ordinary one.",
      ),
      list(
        [
          strong("A shiny picture or a shiny card. "),
          "Collectors call these holographic, or holo, cards. In older sets especially, they were harder to find in packs than plain cards.",
        ],
        [
          strong("A star near the card number. "),
          "On most English sets a small mark beside the number shows how rare the card was in packs: a circle for common, a diamond for uncommon and a star for rare. Newer sets add further marks, and other languages do not always follow the same pattern.",
        ],
        [
          strong("A “1st Edition” stamp. "),
          "Some early English cards carry a small black stamp showing they came from the first print run of their set.",
        ],
        [
          strong("A number higher than the set total. "),
          "A card numbered 4/102 is the fourth card of a 102-card set. A number that runs past the total, such as 199/165, marks an extra card beyond the main list, which collectors call a secret rare.",
        ],
        [
          strong("Age. "),
          "The first English cards came out in 1999. The small print along the bottom of a card includes a copyright line with a year (sometimes several: go by the latest), which gives a rough idea of when it was printed. Old does not mean valuable, but older rare cards in good condition are among the ones collectors look for.",
        ],
      ),
      p(
        "Be ready for an ordinary answer. Most cards in most collections are commons that were printed in very large numbers, and a childhood collection that was played with is usually worn. That is normal, and it is still worth finding out.",
      ),
      p(
        "For each of these clues in more detail, read ",
        link("which Pokémon cards are worth a closer look", VALUABLE),
        ".",
      ),
    ],
  },
  {
    id: "identify",
    title: "Work out what you have",
    blocks: [
      p("To look a card up, or to describe it to a buyer, you need four things:"),
      list(
        [strong("Its name, "), "printed at the top."],
        [
          strong("Its set. "),
          "Most sets have a small symbol printed on every card, and the newest cards may show a short letter code instead. Where it sits depends on when the card was made, and the very first English set has no symbol at all.",
        ],
        [strong("Its number, "), "in one of the bottom corners, written like 4/102 on most cards."],
        [
          strong("Which version it is. "),
          "The same card can exist as a plain print, a holo, a “reverse holo” (usually shiny everywhere except the picture) or a 1st Edition, and the versions are not worth the same.",
        ],
      ),
      p(
        "You only need to do this for the closer-look pile. ",
        link("How to find a Pokémon card's set and number", IDENTIFY),
        " shows where each of these is printed.",
      ),
    ],
  },
  {
    id: "condition",
    title: "Check condition",
    blocks: [
      p(
        "Two copies of the same card can be worth very different amounts, depending on wear. Look at each closer-look card in four places, front and back, under a bright light: the corners, the edges, the surface, and any creases or bends.",
      ),
      p(
        "Loose cards are described with five grades, from Near Mint (almost no wear) to Damaged. Our ",
        link("condition guide", CONDITION),
        " shows what each one looks like. Say what you see: a worn card described accurately is easier to sell than one described hopefully.",
      ),
    ],
  },
  {
    id: "decide",
    title: "Keep, grade or sell",
    blocks: [
      p(
        "You can keep the collection, have a few cards graded, or sell. There is no deadline: cards stored properly will be the same cards next year, so take the time you need.",
      ),
      p(
        "If you sell, the main choice is between selling everything as one lot, which is the least work, and selling the best cards one at a time, which takes longer and can bring more for those cards. ",
        link("Where to sell Pokémon cards", WHERE_TO_SELL),
        " compares the options.",
      ),
      p(
        "Grading is for a small number of cards, not a whole collection. ",
        link("Graded Pokémon cards explained", GRADED),
        " covers what it involves and when it makes sense.",
      ),
    ],
  },
];

/** The three choices side by side, shown under "Keep, grade or sell". */
export const choicesTable: GuideTableData = {
  caption: "Your three choices",
  columns: ["Choice", "What it means", "It suits you if"],
  rows: [
    [
      "Keep",
      "Store the cards properly and leave them as they are.",
      "They mean something to you, or you want more time to decide.",
    ],
    [
      "Grade",
      "Pay a grading company to examine a card, give it a grade and seal it in a hard case.",
      "You have a few cards that are both wanted and in very good condition.",
    ],
    [
      "Sell",
      "Sell the whole lot at once, or the best cards separately.",
      "You would rather the cards went to someone who collects them.",
    ],
  ],
};

/** The closing panel: selling the collection to PokeCap. Only confirmed facts (see src/config/site.ts). */
export const sell = {
  id: "sell-to-us",
  heading: "Selling the lot to us",
  blocks: [
    p(
      "PokeCap buys Pokémon cards and whole collections. You do not need to list every card: a rough count, the years or sets most of it comes from, and the cards you think are the best are enough to start with. Photos help, and the ones you took while sorting will do.",
    ),
    p(
      "Send the form and we reply by email. If your cards are something we can buy, we make you an offer, and if they are not, we tell you that too. Nothing is agreed until you say yes. You can also bring the cards to our table at a card show, or we can arrange a meetup with you in the Ottawa area.",
    ),
    p(strong("Please do not send us anything until we have agreed it with you by email.")),
  ] satisfies Block[],
} as const;
