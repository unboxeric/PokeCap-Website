// TODO(owner): please read this guide and correct anything that does not match how you work.
import { link, list, p, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/identify-a-pokemon-card: "How to find a Pokémon card's set and number".
 *
 * The most visual guide: it shows where the name, set mark, collector number,
 * rarity mark and copyright year are printed, on older cards and newer ones.
 * Card layouts changed several times, so the text describes the two ends of
 * the range, says plainly that the years in between differ, and tells the
 * reader to check both bottom corners instead of promising one position.
 *
 * The drawings are our own simplified sketches (src/components/guides/figures/),
 * not real cards. The two photos are real cards from src/data/card-examples.ts,
 * shown as examples only: nothing here is stock, and nothing carries a price.
 *
 * The title, description and dates are in ./registry.ts.
 */

const CONDITION = "/condition-guide";
const SELL = "/sell";
const VALUABLE = guidePath("valuable-pokemon-cards");

export const lede =
  "Every Pokémon card can be pinned down with four things: its name, its set, its number and its version. Here is where to find each one, on older cards and on newer ones, and how to write a card down so a buyer knows exactly which one you mean.";

/* ------------------------------- where to look ------------------------------- */

/**
 * The five numbered spots on the "where to look" drawings, in order. The
 * numbers on the drawings (src/components/guides/figures/card-anatomy-figure.tsx)
 * match the order of this list, so keep the two in step.
 */
export interface AnatomyPoint {
  /** Short name, shown as a heading beside its number. */
  label: string;
  /** Where to find it, in words, so nothing depends on seeing the drawing. */
  where: string;
}

export const anatomyPoints: readonly AnatomyPoint[] = [
  {
    label: "Name",
    where: "Along the top of the card. Copy all of it, including any tag after it such as ex, V or VMAX.",
  },
  {
    label: "Set mark",
    where:
      "On the oldest cards, a small symbol on the right, just under the picture. On newer cards, a symbol or a short code of letters in a bottom corner, beside the number.",
  },
  {
    label: "Collector number",
    where:
      "In a bottom corner: the bottom right on the oldest cards, the bottom left on recent ones. It is written like 4/102, meaning card 4 of a set of 102.",
  },
  {
    label: "Rarity mark",
    where: "A small circle, diamond or star right beside the number.",
  },
  {
    label: "Copyright year",
    where:
      "In the line of small print along the bottom edge. If it lists several years, go by the latest one. It tells you roughly when the card was printed, not the exact date.",
  },
];

export const whereToLook = {
  id: "where-to-look",
  title: "Where to look",
  /** Above the drawings. */
  intro: [
    p(
      "The two drawings show a typical layout from the first years of the game and a typical recent one. The numbers match the list below them. Positions moved more than once in the years between, so if something is not where the drawing shows it, check both bottom corners.",
    ),
  ] satisfies Block[],
  /** Under the drawings: tells the reader what they are looking at. */
  figureNote: "Simplified drawings to show where things sit. They are not real cards.",
  /** Under the list: numbers that do not look like 4/102. */
  oddNumbers: {
    title: "Numbers that look odd",
    blocks: [
      p("Copy the number exactly as it is printed, even when it looks wrong. A few patterns are normal:"),
      list(
        [
          strong("Higher than the total, such as 199/165. "),
          "The card sits beyond the end of its set's main list. Collectors call it a secret rare.",
        ],
        [strong("Zeros in front, such as 025/198. "), "Common on newer cards. Keep the zeros."],
        [
          strong("Letters in the number, such as TG12/TG30. "),
          "The card belongs to a small group inside a larger set. Keep the letters.",
        ],
        [
          strong("No total, often with letters in front. "),
          "Usually a promotional card, which is numbered in a series of its own.",
        ],
      ),
    ] satisfies Block[],
  },
} as const;

/* ------------------------------ real card examples ----------------------------- */

/**
 * Two real cards that show the difference between an older and a newer layout.
 * `cardId` is an id from src/data/card-examples.ts; the name, set, number and
 * year in the caption come from there, so they cannot drift apart.
 */
export interface LayoutExample {
  cardId: string;
  /** Section the photo is shown in. */
  section: "older-cards" | "newer-cards";
  /** What to notice on this card. Checked against the photo itself. */
  note: string;
}

export const layoutExamples: readonly LayoutExample[] = [
  {
    cardId: "gengar-ex-firered-leafgreen",
    section: "older-cards",
    note: "On this 2004 card the number, the rarity star and the set symbol sit together in the bottom right corner. The year is in the small print at the bottom.",
  },
  {
    cardId: "charizard-ex-151",
    section: "newer-cards",
    note: "On this 2023 card everything is in the bottom left corner: a letter in a box, the set code, the number and two gold stars. The number is higher than the set total.",
  },
];

/** Said under each photo, so nobody mistakes an example for something on sale. */
export const exampleNote = "A real card, shown as an example. It is not for sale here.";

/* ---------------------------------- sections ---------------------------------- */

export const fourThings: ContentSection = {
  id: "four-things",
  title: "The four things that identify a card",
  blocks: [
    p(
      "The same Pokémon has been printed on a great many different cards over the years, so the name is never enough. Together, these four leave no doubt:",
    ),
    list(
      [strong("Name. "), "Printed along the top."],
      [
        strong("Set. "),
        "The release the card belongs to. The card does not usually spell the set's name out. It shows a small symbol or a short code instead.",
      ],
      [strong("Collector number. "), "Written like 4/102: card 4 of a set of 102."],
      [
        strong("Version. "),
        "Whether it is a holo, a reverse holo, a 1st Edition or a promo, and which language it is in.",
      ],
    ),
    p(
      "Two more things are printed nearby and help: the rarity mark and the year. Condition is a separate matter, because it describes your copy and not which card it is. The ",
      link("condition guide", CONDITION),
      " covers that.",
    ),
  ],
};

export const olderCards: ContentSection = {
  id: "older-cards",
  title: "Older cards",
  blocks: [
    p("On English cards from the first few years, 1999 to the early 2000s, look for:"),
    list(
      ["The number and the rarity mark together in the bottom right corner."],
      [
        "The set symbol on the right, just under the picture. Cards from the very first English set have no symbol there at all, and that gap is itself the clue.",
      ],
      ["On some cards, a small black “1st Edition” stamp, usually just below the left side of the picture."],
      ["A copyright line that lists several years. Go by the latest one."],
    ),
    p(
      "A few years later the layout changed, and the set symbol moved down beside the number. Sets after that moved things again, which is why the safest habit is to read along the whole bottom edge.",
    ),
  ],
};

export const newerCards: ContentSection = {
  id: "newer-cards",
  title: "Newer cards",
  blocks: [
    p("On recent English cards everything sits in one row in the bottom left corner:"),
    list(
      [
        strong("The set mark. "),
        "A small symbol on sets up to about 2022. On sets from 2023 it is a short code of letters in a box, with the language beside it (EN for English).",
      ],
      [strong("The collector number. "), "Often with zeros in front."],
      [
        strong("The rarity mark. "),
        "A circle, a diamond or a star, with two or three stars or gold stars on the rarest cards.",
      ],
      [
        strong("A single letter in a small box. "),
        "This marks which cards can be used in tournaments. It is not part of the number, and you can leave it out.",
      ],
    ),
    p("The copyright year is in the small print at the very bottom, the same as on older cards."),
  ],
};

export const versions: ContentSection = {
  id: "versions",
  title: "Versions: holo, reverse holo, 1st Edition and promo",
  blocks: [
    p(
      "One card can exist in more than one version, and a buyer needs to know which one you have. Tilt the card under a light and check for:",
    ),
    list(
      [strong("Holo. "), "The picture shines. If nothing on the card shines, it is a non-holo."],
      [
        strong("Reverse holo. "),
        "The picture is plain and the rest of the front shines. It usually has the same number as the ordinary version, so say “reverse holo” in words.",
      ],
      [
        strong("1st Edition. "),
        "A small black stamp on some early English cards, usually just below the left side of the picture. A card from the same set without the stamp is called unlimited.",
      ],
      [
        strong("Promo. "),
        "Usually a black star with the word PROMO, often where the set mark would be, and a number from a series of its own.",
      ],
      [
        strong("Stamped. "),
        "Some cards carry an extra stamp on the picture, for example from an event or a boxed product. Mention any stamp you see.",
      ],
    ),
    p(
      "The very first English set also has earlier and later printings that differ in small ways. Collectors call the earliest ones shadowless. A clear photo is the easiest way to tell them apart.",
    ),
    p(
      "Not sure which version you have? Say what you see. “The whole card is shiny except the picture” is a perfectly good description. ",
      link("Which Pokémon cards are worth a closer look", VALUABLE),
      " explains why the version matters.",
    ),
  ],
};

export const languages: ContentSection = {
  id: "languages",
  title: "Languages",
  blocks: [
    p(
      "Pokémon cards are printed in many languages, and the language is part of what the card is. An English card and the same card in French or Japanese are bought and sold as different things.",
    ),
    list(
      ["Say which language the card is in. In Canada, French cards can turn up alongside English ones."],
      [
        "Japanese cards are grouped into different sets with different numbers, and many show rarity as letters, such as C, U or R, instead of a shape. Do not try to match one to an English set.",
      ],
      ["If you cannot read the name, write down the number and the year, and add a photo."],
    ),
    p(
      "Not sure whether cards in another language are something we buy? ",
      link("Send the form anyway", SELL),
      " and we will tell you.",
    ),
  ],
};

/** How to put a card into one line. The order matches the alt text of the card photos: name, set, number. */
export const writeItDown = {
  id: "write-it-down",
  title: "How to write it down",
  intro: [p("Use the same order every time: name, set, number, version, condition.")] satisfies Block[],
  /** Shown as a list of examples. The first two are the cards pictured above. */
  examples: [
    "Gengar ex, EX FireRed & LeafGreen, 108/112, Lightly Played",
    "Charizard ex, Scarlet & Violet 151, 199/165, Near Mint",
    "Bulbasaur, Scarlet & Violet 151, 001/165, reverse holo, Near Mint",
    "Pikachu, Jungle, 60/64, 1st Edition, Moderately Played",
  ],
  examplesNote:
    "These lines show the format only. The conditions are made up, and none of these cards is for sale here.",
  outro: [
    p(
      "If you do not know the set's name, leave it out and give the number and the year from the copyright line. With those and a photo, a buyer can work out the rest.",
    ),
    p(
      "For more than a handful of cards you do not need a line for every one. On the ",
      link("sell form", SELL),
      ", list the cards that stand out in this way and describe the rest with a rough count. Photos are optional, but they help: put them in a shared album and paste the link into the form.",
    ),
  ] satisfies Block[],
} as const;

/** Every section in page order, for the "On this page" list. */
export const sectionOrder: readonly Pick<ContentSection, "id" | "title">[] = [
  fourThings,
  whereToLook,
  olderCards,
  newerCards,
  versions,
  languages,
  writeItDown,
];
