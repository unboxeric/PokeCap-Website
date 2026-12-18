// TODO(owner): please read this guide and correct anything that does not match how you work.
import type { GuideTableData } from "@/components/guides/guide-table";
import { siteConfig } from "@/config/site";
import { facts } from "../facts";
import { link, list, p, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/graded-pokemon-cards: "Graded Pokémon cards explained".
 *
 * What a slab is, how to read its label, what the numbers mean, and a balanced
 * answer to "should I grade before selling". It gives no fees, no waiting
 * times and no prices, because all three change and none is ours to promise.
 *
 * This is the one guide that names grading companies. It names the three
 * long-established ones, neutrally and without recommending any, because their
 * names are what a reader will see printed on a slab.
 * TODO(owner): the rest of the site avoids naming them. Remove the list in the
 * "companies" section if you would rather keep it that way.
 *
 * What PokeCap does with graded cards comes from src/config/site.ts and the
 * existing /faq and /condition-guide wording: it buys them, and asks for the
 * company, the grade and the certification number.
 *
 * The title, description and dates are in ./registry.ts.
 */

const CONDITION = "/condition-guide";
const SELL = "/sell";
const SCHEDULE = "/schedule";
const VALUABLE = guidePath("valuable-pokemon-cards");
const STORE = guidePath("store-and-ship-pokemon-cards");

export const lede =
  "A graded card has been checked by a grading company, given a number for its condition and sealed in a hard plastic case. This guide explains what the label says, what the numbers mean, and how to decide whether grading a card before you sell it is worth the money and the wait.";

/* ------------------------------ reading the label ------------------------------ */

/**
 * The four numbered parts of a slab label. The numbers on the drawing
 * (src/components/guides/figures/slab-label-figure.tsx) match the order of
 * this list, so keep the two in step.
 */
export interface LabelPoint {
  label: string;
  detail: string;
}

export const labelPoints: readonly LabelPoint[] = [
  { label: "The grading company", detail: "Its name or logo." },
  {
    label: "The card",
    detail: "Usually the year, the set, the card's name and number, and the version, such as holo or 1st Edition.",
  },
  {
    label: "The grade",
    detail: "A number, often with a word or two beside it such as Mint or Gem Mint.",
  },
  {
    label: "The certification number",
    detail: "A serial number that belongs to that one slab, often with a barcode or a QR code.",
  },
];

export const readingTheLabel = {
  id: "label",
  title: "Reading the label",
  intro: [
    p("The label sits at the top of the case. Layouts differ from company to company, but most show four things:"),
  ] satisfies Block[],
  figureNote: "A simplified drawing of a slab. It is not a real label or a real card.",
  outro: [
    p(
      "The certification number is the useful one. Each of the main companies has a page on its own website where you can type the number in and see which card and grade it belongs to. If the answer does not match the slab in your hand, something is wrong. Fake and tampered slabs exist, which is why buyers check.",
    ),
    p(
      "Some labels show more: four separate scores for centring, corners, edges and surface, or a word in place of a number. “Authentic”, for example, means the company confirmed the card is real without giving it a numbered grade.",
    ),
  ] satisfies Block[],
} as const;

/* ------------------------------------ tables ------------------------------------ */

/** The scale in plain words, shown under "The 1 to 10 scale in plain words". */
export const scaleTable: GuideTableData = {
  caption: "What the grade numbers mean, roughly",
  columns: ["Grade", "In plain words", "What you would see"],
  rows: [
    ["10", "As good as it gets", "No wear you can find, sharp corners, a clean surface and a well-centred picture"],
    ["9", "Mint", "One tiny flaw, such as a speck of white on a corner or a picture slightly off centre"],
    ["7\u00a0to\u00a08", "Near mint", "Light wear that shows on a close look: a little whitening, a faint scratch"],
    ["5\u00a0to\u00a06", "Lightly to moderately worn", "Wear that is easy to see: whitening along the edges, scratches, softer corners"],
    ["3\u00a0to\u00a04", "Well worn", "Rounded corners and heavy whitening, possibly a light crease"],
    ["1\u00a0to\u00a02", "Heavily worn or damaged", "Creases, heavy scuffing, stains or other damage"],
  ],
};

/** Raw and graded cards side by side, shown under "Raw condition against a grade". */
export const rawTable: GuideTableData = {
  caption: "A raw card and a graded card compared",
  columns: ["What differs", "Raw card", "Graded card"],
  rows: [
    ["Condition is judged by", "Whoever is describing it", "A grading company"],
    ["Written as", "Near Mint, Lightly Played and so on", "A number, with the company's name"],
    ["Kept in", "A sleeve, a toploader or a binder", "A sealed case"],
    ["To describe it", "Name, set, number, version and condition", "Company, grade and certification number"],
  ],
};

/* ----------------------------------- sections ----------------------------------- */

export const whatGradingIs: ContentSection = {
  id: "what",
  title: "What grading is",
  blocks: [
    p(
      "Grading is a paid service. You send a card to a grading company. Its graders check that the card is genuine, examine its condition and give it a grade, usually a number from 1 to 10. The card comes back sealed in a rigid plastic case with a label at the top.",
    ),
    p(
      "Collectors call the case a slab, and a card that has not been graded a raw card. A slab is made to show if someone has opened it.",
    ),
    p(
      "The point of a slab is trust. A buyer who cannot hold the card can still rely on an independent opinion of its condition, and the case keeps the card as it was on the day it was graded.",
    ),
    p(
      "A grade is a careful opinion about condition. It is not a statement of value: a common card with a top grade is still a common card. ",
      link("Which Pokémon cards are worth a closer look", VALUABLE),
      " covers what makes a card wanted in the first place.",
    ),
  ],
};

export const scale: ContentSection = {
  id: "scale",
  title: "The 1 to 10 scale in plain words",
  blocks: [
    p(
      "Most companies grade from 1 to 10, and 10 is the best. Each company words its scale a little differently, some use half grades such as 8.5 or 9.5, and some have more than one level at the very top. As a rough guide:",
    ),
  ],
};

/** Shown under the scale table. */
export const scaleNotes: readonly Block[] = [
  p(
    "This is our plain-language summary, not any company's official wording. Each company publishes its own standards.",
  ),
  p(
    "Graders look at the things you would, the corners, edges and surface, and at one more: centring, which is how evenly the picture sits inside its border. Centring is decided at the factory. That is why a card can go straight from the pack into a sleeve and still not get a 10.",
  ),
  p(
    "The steps at the top are small to look at and large in effect. The difference between a 9 and a 10 can be hard to see with the naked eye, yet buyers treat the two very differently.",
  ),
];

export const companies: ContentSection = {
  id: "companies",
  title: "The main grading companies",
  blocks: [
    p("The names you are most likely to see on a Pokémon slab belong to three long-established companies:"),
    list(
      [strong("PSA"), " (Professional Sports Authenticator)"],
      [strong("BGS"), " (Beckett Grading Services)"],
      [strong("CGC"), " (Certified Guaranty Company)"],
    ),
    p(
      "There are others, including newer companies and companies based in other countries. We list these three because theirs are the labels you are most likely to come across, not as a recommendation.",
    ),
    p(
      "Each company has its own standards, its own label and its own case, so a 9 from one is not automatically equal to a 9 from another. Buyers also value the companies differently for the same card. Always give the company's name together with the grade.",
    ),
  ],
};

export const shouldYouGrade: ContentSection = {
  id: "should-you-grade",
  title: "Should you grade before selling?",
  blocks: [
    p(
      "Sometimes, and less often than people hope. Grading costs money and time, and it does not always pay for itself.",
    ),
    p(strong("What grading can do for you:")),
    list(
      [
        "Settle the questions of whether the card is real and what condition it is in. That matters most when you sell to a stranger online.",
      ],
      ["Raise what a buyer will pay, if the card is one collectors want and the grade comes back high."],
      ["Protect the card."],
    ),
    p(strong("What it costs you:")),
    list(
      [
        strong("Money. "),
        "There is a fee for every card, plus postage and insurance in both directions. From Canada that can mean sending cards across the border, or paying a go-between to submit them for you.",
      ],
      [
        strong("Time. "),
        "Your card is away for as long as the company takes, and that changes with how busy it is and the service you pay for.",
      ],
      [
        strong("Certainty. "),
        "You do not choose the grade. A card that comes back lower than you hoped can sell for about the same as a raw copy, and the fee is gone either way.",
      ],
    ),
    p(
      "A sensible test: grading is worth considering when the card is clearly one collectors want, you have checked it closely and found almost nothing wrong, and you can afford to wait. If any of those is missing, selling the card raw is usually the simpler choice.",
    ),
    p(
      "If you plan to sell to a card buyer and not to another collector, ask before you pay for grading. A buyer looks at the card's condition either way. You do not need to grade anything to sell it to us.",
    ),
  ],
};

export const rawAgainstGrade: ContentSection = {
  id: "raw",
  title: "Raw condition against a grade",
  blocks: [
    p(
      "Loose cards are described in words: Near Mint, Lightly Played and so on, as in our ",
      link("condition guide", CONDITION),
      ". Those words are the judgment of whoever is describing the card. A grade is a grading company's number. The two do not convert neatly.",
    ),
    list(
      [
        strong("The words can mislead. "),
        "On one widely used grading scale, the grade named Near Mint is a 7, three steps below the top. “Near Mint” in a description does not mean a 9 or a 10.",
      ],
      [
        strong("Graders count things a quick look misses. "),
        "Centring, faint print lines from the factory, and tiny dents you only see at an angle.",
      ],
      [
        strong("Nobody can promise a grade in advance. "),
        "“Would grade a 10” in a listing is a hope, not a fact.",
      ],
    ),
  ],
};

/** Shown under the raw-against-graded table. */
export const rawNotes: readonly Block[] = [
  p("Leave a graded card in its case. Once a slab has been opened, the grade no longer goes with the card."),
];

/** The closing panel: selling slabs to PokeCap. Only confirmed facts (see src/config/site.ts). */
export const sell = {
  id: "selling",
  heading: "Selling graded cards to us",
  blocks: [
    p(
      `${facts.name} buys graded cards as well as raw ones. On the `,
      link("sell form", SELL),
      ", or in person, tell us three things from the label: the grading company, the grade and the certification number.",
    ),
    list(
      ["Leave the card in its case."],
      [
        "Mention any scratches or cracks on the case itself. They do not change the grade, but they are worth a line, and a photo helps.",
      ],
      ["If you have several slabs, a photo that shows the labels saves you typing them all out."],
    ),
    p(
      `You can also bring slabs to our table at a card show, or to a meetup we arrange with you in ${siteConfig.inPerson.meetupArea}. The `,
      link("show schedule", SCHEDULE),
      " lists the dates we have announced. Slabs scratch and crack more easily than they look, so ",
      link("pack them with care", `${STORE}#graded-sealed`),
      ".",
    ),
    p(
      "If your cards are something we can buy, we make you an offer. You are free to say no, and nothing is agreed until you say yes.",
    ),
  ] satisfies Block[],
} as const;

/** Every section in page order, for the "On this page" list. */
export const sectionOrder: readonly Pick<ContentSection, "id" | "title">[] = [
  whatGradingIs,
  readingTheLabel,
  scale,
  companies,
  shouldYouGrade,
  rawAgainstGrade,
  { id: sell.id, title: sell.heading },
];
