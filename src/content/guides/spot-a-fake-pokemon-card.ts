// TODO(owner): please read this guide and correct anything that does not match how you work.
import type { GuideTableData } from "@/components/guides/guide-table";
import { facts } from "../facts";
import { link, list, p, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/spot-a-fake-pokemon-card: "How to spot a fake Pokémon card".
 *
 * General, widely known checks a careful collector can make with their eyes,
 * a real card to compare against and, with care, a phone torch. No check here
 * harms a card: the guide says plainly not to rip, bend, burn, soak or scratch
 * one, because a test that ruins a real card proves nothing worth having.
 *
 * It makes no promise that PokeCap can authenticate a card, and gives no
 * figures, because there are none we could stand behind.
 *
 * The title, description and dates are in ./registry.ts.
 */

const SELL = "/sell";
const CONTACT = "/contact";
const CONDITION = "/condition-guide";
const IDENTIFY = guidePath("identify-a-pokemon-card");
const GRADED = guidePath("graded-pokemon-cards");
const JAPANESE = guidePath("japanese-pokemon-cards");

export const lede =
  "Fake Pokémon cards are common, and some are good enough to fool a quick glance. Most give themselves away to a slow look, side by side with a card you know is real. This guide covers what to check, in order, without harming the card.";

/** The checks at a glance, shown under "The checks at a glance". */
export const checksTable: GuideTableData = {
  caption: "What to look at, and the warning signs",
  columns: ["Check", "On a real card", "Warning signs"],
  rows: [
    ["Print", "Sharp text and crisp artwork", "Blurry or fuzzy edges, dotty colours, smudged lines"],
    ["Words", "The usual typeface, spelled correctly, with the accent in Pokémon", "Odd lettering, spelling mistakes, a missing é"],
    ["Back", "An even blue border with the same swirl as your real cards", "Too light, too purple, too dark or blotchy"],
    ["Feel and finish", "Like the other cards from the same era", "Too glossy, too thin, too thick or waxy"],
    ["Holo foil", "Shine where it belongs for that card", "Rainbow foil over the whole card, or a flat, plasticky shine"],
    ["Symbols", "Energy and set symbols neat, round and centred", "Symbols the wrong size, off centre or oddly drawn"],
  ],
};

export const sections: readonly ContentSection[] = [
  {
    id: "first",
    title: "Before you start",
    blocks: [
      p(
        "The best tool is a real card. Find a common card you are sure about, ideally from the same set or at least the same few years, because cards have changed over time. Then compare the two in good daylight.",
      ),
      list(
        [strong("Look, do not test to destruction. "), "Every check below can be made without harming the card."],
        [strong("Hold cards by the edges, "), "with clean, dry hands, and keep sleeved cards in their sleeves where you can."],
        [
          strong("Weigh up several signs, not one. "),
          "A real card can have a printing flaw, and a good fake can pass a single test. It is the pattern that tells you.",
        ],
      ),
    ],
  },
  {
    id: "checks",
    title: "The checks at a glance",
    blocks: [
      p(
        "Each one is explained below. Print quality and the back of the card catch a great many fakes, so start there.",
      ),
    ],
  },
  {
    id: "print",
    title: "Print quality and lettering",
    blocks: [
      p(
        "Real cards are printed sharply. Look closely at the small text in the attacks and at the bottom of the card. On a fake it is often blurry, slightly thicker or set in a typeface that is close but not quite right.",
      ),
      list(
        ["Spelling mistakes and odd grammar are a strong sign. So is “Pokemon” printed without the accent on the e."],
        [
          "Check the numbers. Hit points or damage that seem far too high for the card, or a card number that does not belong to that set, are worth a second look. ",
          link("How to find a Pokémon card's set and number", IDENTIFY),
          " shows where to look.",
        ],
        ["The artwork should be crisp, with clean outlines. Washed-out colours, or colours that are far too strong, are a warning."],
      ),
    ],
  },
  {
    id: "symbols",
    title: "Energy symbols and set symbols",
    blocks: [
      p(
        "The small round energy symbols next to each attack, and the set symbol near the bottom, are hard to copy well. On a real card they are neat, evenly sized and sit where you expect.",
      ),
      list(
        ["Compare them with the same symbols on your real card. Wrong sizes, uneven circles or symbols drawn in a slightly different style are common on fakes."],
        ["A set symbol that does not match the set the card claims to be from is a clear sign."],
      ),
    ],
  },
  {
    id: "back",
    title: "The back of the card",
    blocks: [
      p(
        "Turn both cards over and put them side by side. The back of a fake is often the easiest giveaway: the blue may be too light, too dark or tinted purple, and the swirl pattern may be blurred or blotchy.",
      ),
      p(
        "Older Japanese cards have a completely different back from English ones, so compare like with like. ",
        link("Japanese Pokémon cards explained", JAPANESE),
        " covers that.",
      ),
    ],
  },
  {
    id: "stock",
    title: "Card stock and finish",
    blocks: [
      p(
        "Real cards have a particular feel: firm but not stiff, with a finish that is neither very glossy nor dull. Many fakes feel too smooth and shiny, too flimsy, or oddly thick.",
      ),
      p(
        "Look at the edge of the card under a bright light. Many real cards show a thin dark line through the middle of the edge, which is a layer inside the card. Its absence is not proof on its own, but it is one more clue.",
      ),
      p(
        "Some modern special cards have a textured surface you can feel with a fingertip, like fine ridges. A fake of one of those cards is often completely smooth.",
      ),
    ],
  },
  {
    id: "holo",
    title: "Holo foil",
    blocks: [
      p(
        "Tilt the card slowly under a light. On a real holo card, the shine sits in a particular place and pattern for that card: in the picture for a classic holo, across the rest of the card for a reverse holo.",
      ),
      p(
        "Fakes often get this wrong. Look for a rainbow foil that covers the whole card, a pattern that does not match a real copy, or a flat shine that looks printed on rather than catching the light.",
      ),
    ],
  },
  {
    id: "light",
    title: "The light test, with care",
    blocks: [
      p(
        "Some collectors hold a card in front of a phone torch in a dark room and compare how much light shines through it with a real card from the same era. Many fakes let through much more light, or almost none.",
      ),
      list(
        [
          strong("Treat it as a hint, not a verdict. "),
          "Real cards from different years and printings let through different amounts of light, so only a close match in age means anything.",
        ],
        ["Use a phone torch for a few seconds, not a lamp or anything hot, and keep the card in its sleeve."],
      ),
    ],
  },
  {
    id: "never",
    title: "What not to do",
    blocks: [
      p(
        "You will see videos of people tearing, bending, burning or soaking a card to prove it is real. Please do not. Those tests destroy a real card just as surely as a fake one, and the damage cannot be undone.",
      ),
      list(
        ["Do not rip, bend or crease a card."],
        ["Do not wet it, heat it or hold it to a flame."],
        ["Do not scratch the surface or peel at the edge to see the layers."],
        ["Do not open a graded case to check the card inside."],
      ),
      p(
        "For graded cards, check the certification number on the grading company's own website instead. ",
        link("Graded Pokémon cards explained", GRADED),
        " says how.",
      ),
    ],
  },
  {
    id: "found-one",
    title: "If you think a card is fake",
    blocks: [
      p(
        "It happens to careful collectors too, often with cards bought online, in cheap bundles or as gifts. A fake is not a reflection on you.",
      ),
      list(
        ["Keep it apart from your real cards, so it does not get mixed back in later."],
        ["If you bought it recently, contact the seller or the marketplace you used. Many have a way to report it."],
        ["If you ever pass the card on, say plainly that it is not genuine."],
      ),
    ],
  },
];

/** The closing panel: unsure cards and PokeCap. Promises nothing the config does not confirm. */
export const sell = {
  id: "selling",
  heading: "Not sure about a card you want to sell?",
  blocks: [
    p(
      "You do not have to settle every doubt before you get in touch. On the ",
      link("sell form", SELL),
      ", mention the cards you are unsure about and link to clear photos of the front and the back of each. An offer is based on your description and photos, so saying what you are unsure about helps us both.",
    ),
    p(
      "Condition matters as much as whether a card is real. The ",
      link("condition guide", CONDITION),
      " explains how to check it. For anything else, ",
      link("send us a message", CONTACT),
      `. ${facts.name} replies by email.`,
    ),
  ] satisfies Block[],
} as const;

/** Every section in page order, for the "On this page" list. */
export const sectionOrder: readonly Pick<ContentSection, "id" | "title">[] = [
  ...sections,
  { id: sell.id, title: sell.heading },
];
