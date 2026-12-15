// TODO(owner): please read this guide and correct anything that does not match how you work.
import type { GuideTableData } from "@/components/guides/guide-table";
import { siteConfig } from "@/config/site";
import { facts } from "../facts";
import { link, list, p, steps, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/valuable-pokemon-cards: "Which Pokémon cards are worth a closer look".
 *
 * Written for someone going through a collection who does not know the hobby.
 * It explains the clues that make a card worth looking up, and it contains no
 * prices, price ranges or "worth up to" figures on purpose: prices move, and
 * the site never quotes one. The card facts are the stable, widely known ones;
 * where a detail changes between eras the text says so.
 *
 * The last section says what PokeCap does (it makes an offer) using only what
 * src/config/site.ts confirms. Whether PokeCap does appraisals has NOT been
 * confirmed, so the text explains the difference without saying either way.
 *
 * The title, description and dates are in ./registry.ts.
 */

const CONDITION = "/condition-guide";
const SELL = "/sell";
const IDENTIFY = guidePath("identify-a-pokemon-card");
const GRADED = guidePath("graded-pokemon-cards");
const OLD_CARDS = guidePath("old-pokemon-cards");
const WHERE_TO_SELL = guidePath("where-to-sell-pokemon-cards");

export const lede =
  "Most cards in a collection are ordinary, and a few are not. These are the clues that tell you which ones deserve a closer look. There are no prices on this page, because prices move and any list would soon be wrong.";

/**
 * One real card that shows several of the clues at once, pictured under
 * "Clues printed on the card". `cardId` is an id from src/data/card-examples.ts.
 * It is an example of what the clues look like, never stock, and it has no price.
 */
export const clueExample = {
  cardId: "umbreon-vmax-evolving-skies",
  note: "Three clues on one card: VMAX after the name, artwork that fills the whole front, and a number higher than the set total.",
  disclaimer: "A real card, shown as an example. It is not for sale here.",
} as const;

/** Older and newer cards side by side, shown under "Older cards and newer cards". */
export const erasTable: GuideTableData = {
  caption: "Older and newer cards: what tends to matter",
  columns: ["What to check", "Older cards (1999 to the early 2000s)", "Newer cards"],
  rows: [
    [
      "The cards people look for",
      "Holo cards, 1st Edition stamps and well-known Pokémon from the first sets",
      "Special artwork cards, often numbered above the set total",
    ],
    [
      "Rarity marks",
      "Three: a circle, a diamond and a star",
      "More of them, with extra stars or gold stars on the rarest cards",
    ],
    [
      "Condition",
      "Clean copies are harder to find, because many were played with and carried around loose",
      "Clean copies are easier to find, so collectors expect them",
    ],
    ["The usual mistake", "Thinking every old card is valuable", "Thinking every shiny card is valuable"],
  ],
};

export const sections: readonly ContentSection[] = [
  {
    id: "wanted",
    title: "What makes a card wanted",
    blocks: [
      p(
        "A card is worth something when more people want it than can easily find it. Three things decide that, and they work together:",
      ),
      list(
        [
          strong("Who is on it. "),
          "Cards of well-loved Pokémon, and cards with artwork people remember, have more collectors looking for them.",
        ],
        [
          strong("How hard it is to find. "),
          "Some cards were rare in the pack. Others were easy to get once and are hard to find now, because they are old and clean copies are scarce.",
        ],
        [
          strong("Its condition. "),
          "Collectors pay most for clean copies. The same card with worn corners or a crease is a different thing to them.",
        ],
      ),
      p(
        "No single clue settles it. A rare card of a Pokémon few people collect can be worth little, and a worn copy of a famous card can still be wanted. Treat everything below as a reason to look closer, not as a verdict.",
      ),
    ],
  },
  {
    id: "clues",
    title: "Clues printed on the card",
    blocks: [
      p(
        "Lay the card face up in good light and check for these. ",
        link("How to find a Pokémon card's set and number", IDENTIFY),
        " shows where each one is printed.",
      ),
      list(
        [
          strong("The rarity mark. "),
          "A small shape beside the card number, in a bottom corner. On most English sets a circle means common, a diamond means uncommon and a star means rare. Recent sets add more marks for their rarest cards, such as two or three stars, or stars in gold. A star is where to start looking. It does not make a card valuable by itself.",
        ],
        [
          strong("A shiny picture. "),
          "A card whose picture glints when you tilt it is called a holographic card, or a holo. In the earliest sets the holo cards were the hardest ones to find in a pack.",
        ],
        [
          strong("A shiny card with a plain picture. "),
          "This is a reverse holo. In many sets even the common cards come in a reverse holo version, so shine alone proves little.",
        ],
        [
          strong("A number higher than the set total. "),
          "A card numbered something like 199/165 sits beyond the end of its set's main list. Collectors call these secret rares, and they are among the hardest cards in a set to find in a pack.",
        ],
        [
          strong("A “1st Edition” stamp. "),
          "Some early English cards carry a small black stamp, usually just below the left side of the picture. It marks the first print run of that set.",
        ],
        [
          strong("Artwork that fills the card, a gold finish, or a surface you can feel. "),
          "Many of the top cards in newer sets have a picture that covers the whole front, a gold colour all over, or fine ridges that catch the light.",
        ],
        [
          strong("Extra letters or a star after the name. "),
          "Tags such as ex, EX, GX, V, VMAX and VSTAR mark a stronger card in the game. They were harder to find than ordinary cards, but many of them are still plentiful. On some cards from the mid-2000s a small gold star after the name marks a much scarcer card.",
        ],
        [
          strong("A stamp on the picture, or the word PROMO. "),
          "Cards given out at events, in boxed products or through promotions often carry a stamp or a black star with the word PROMO. Some were handed out very widely and some were not, so look these up one at a time.",
        ],
      ),
    ],
  },
  {
    id: "older-newer",
    title: "Older cards and newer cards",
    blocks: [
      p(
        "The game began in Japan in 1996, and the first English cards followed in 1999. People often talk about vintage and modern cards, but there is no agreed line between the two. What helps is knowing that collectors look for different things in the oldest cards and the newest ones, as the table below shows.",
      ),
      p(
        "To see roughly how old a card is, read the copyright line in the small print along its bottom edge. If it lists several years, go by the latest one.",
      ),
      p(
        "Age alone is not value. A common card from 1999 is still a common card. The other way round, a card printed last year can be wanted if it is one of the hard ones to find.",
      ),
    ],
  },
  {
    id: "condition",
    title: "Condition changes everything",
    blocks: [
      p(
        "Two copies of the same card can be far apart in value because of wear alone. A crease, a bend or white wear along the edges matters more than most people expect, and it matters most on the cards collectors want most.",
      ),
      p(
        "So before you get your hopes up about a card, look at its corners, edges and surface under a bright light, front and back. The ",
        link("condition guide", CONDITION),
        " walks through it step by step.",
      ),
      p(
        "Please do not try to improve a card. Cleaning it, pressing it flat, trimming it or colouring in a worn edge damages it, and buyers and grading companies look for exactly that. ",
        link("Found your old Pokémon cards? Start here", OLD_CARDS),
        " covers how to handle cards safely.",
      ),
    ],
  },
  {
    id: "look-up",
    title: "How to look up what a card sells for",
    blocks: [
      steps(
        [
          strong("Pin down exactly which card it is. "),
          "You need its name, set, number and version. Two cards showing the same Pokémon can be very different cards. ",
          link("Our guide to finding the set and number", IDENTIFY),
          " shows how.",
        ],
        [
          strong("Look at sold prices, not asking prices. "),
          "Anyone can ask any price for a card. What tells you something is what copies have actually sold for. Some large online marketplaces let you narrow a search to sold or completed listings, and some websites track recent card sales.",
        ],
        [
          strong("Compare like with like. "),
          "Same version, same language, similar condition. The price of a ",
          link("graded card", GRADED),
          " says little about a loose one, and a 1st Edition price says nothing about the version without the stamp.",
        ],
        [
          strong("Look at several recent sales. "),
          "One high sale is not the going rate. Note the range across a handful of recent ones, and check which currency the site is showing.",
        ],
      ),
      p(
        "What you find this way is roughly what collectors pay each other. Anyone who buys cards in order to sell them again offers less than that, because they have to cover their time, their costs and the chance that a card does not sell. ",
        link("Where to sell Pokémon cards", WHERE_TO_SELL),
        " compares the options.",
      ),
    ],
  },
  {
    id: "common",
    title: "Most cards are common",
    blocks: [
      p(
        "It is kinder to say this plainly: in most collections, most of the cards are commons, uncommons and Energy cards that are worth very little one by one. That is normal, and it says nothing bad about the collection.",
      ),
      p("It is still worth going through the pile once. Pull out and set aside anything:"),
      list(
        ["with a star beside its number, or more than one"],
        ["that is shiny, especially if the picture is shiny"],
        ["with a stamp, a gold finish or artwork that fills the card"],
        ["numbered above its set total"],
        ["with 1999 or an early 2000s year in its copyright line"],
        ["sealed in a hard plastic case"],
      ),
      p(
        "That small pile is the one to identify and check card by card. The rest can be described with a rough count. Whether a buyer wants the ordinary cards as well varies from buyer to buyer, so ask.",
      ),
    ],
  },
];

/**
 * The closing panel: what PokeCap does, and what an offer is and is not.
 * Only confirmed facts (see src/config/site.ts).
 */
export const sell = {
  id: "offer",
  heading: "An offer, not an appraisal",
  blocks: [
    p(
      `${facts.name} buys Pokémon cards and collections. Tell us what you have through the `,
      link("sell form", SELL),
      `, bring your cards to our table at a card show, or arrange a meetup with us in ${siteConfig.inPerson.meetupArea}.`,
    ),
    p(
      "If your cards are something we can buy, we make you an offer: the amount we would pay for those cards on the day we make it. If they are not, we tell you that too. You are free to say no, and nothing is agreed until you say yes.",
    ),
    p(
      strong("An offer is not an appraisal. "),
      "It does not say what a card would sell for somewhere else, and it is not a written valuation of the kind an insurer or an estate asks for. It is what one buyer would pay.",
    ),
    p(
      "You do not have to work out any values before you write to us. The clues on this page are enough to tell us which cards stand out, and a rough count covers the rest.",
    ),
  ] satisfies Block[],
} as const;
