// TODO(owner): please read this guide and correct anything that does not match how you work.
import type { GuideTableData } from "@/components/guides/guide-table";
import { siteConfig } from "@/config/site";
import { facts } from "../facts";
import { link, list, p, steps, strong, type Block, type ContentSection } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/sealed-pokemon-product: "Sealed Pokémon product: what counts as sealed".
 *
 * The common kinds of sealed product, what "sealed" really means, the risk of
 * resealed packs and boxes, and how to photograph sealed product for the sell
 * form. It gives no pack counts, no prices and no "sealed is an investment"
 * claims: contents differ from product to product and change over time.
 *
 * PokeCap buys sealed product (src/content/faq.ts, src/content/about.ts).
 * The photo advice matches the sell page: a link to a shared album.
 *
 * The title, description and dates are in ./registry.ts.
 */

const SELL = "/sell";
const CONTACT = "/contact";
const SCHEDULE = "/schedule";
const STORE = guidePath("store-and-ship-pokemon-cards");
const OLD_CARDS = guidePath("old-pokemon-cards");
const JAPANESE = guidePath("japanese-pokemon-cards");

export const lede =
  "Sealed product means packs and boxes that are still exactly as they left the factory. It sounds simple, but a torn corner, a loose wrap or a missing pack changes what something is. This guide explains the common kinds, what to check, and how to photograph them if you want to sell.";

/** The common products, shown under "The common kinds". */
export const productsTable: GuideTableData = {
  caption: "Common kinds of sealed Pokémon product",
  columns: ["Product", "What it is", "What keeps it sealed"],
  rows: [
    ["Booster pack", "A foil or plastic wrapper with a handful of random cards", "The pack itself, crimped shut at the top and bottom"],
    ["Booster box", "A display box holding a set number of booster packs", "A clear factory wrap around the box"],
    ["Elite Trainer Box", "A larger box with packs and extras such as sleeves, dice and markers", "A clear factory wrap around the box"],
    ["Tin", "A metal tin with packs and usually a promotional card", "Usually a clear factory wrap around the tin"],
    ["Blister or collection box", "Packs with a promotional card, in a plastic tray or a printed box", "The plastic shell, or a wrap or seals on the box"],
  ],
};

export const sections: readonly ContentSection[] = [
  {
    id: "kinds",
    title: "The common kinds",
    blocks: [
      p(
        "Pokémon has been sold in many shapes over the years, in English, Japanese and other languages. These are the ones you are most likely to find. What each one contains differs from product to product, so check the box itself rather than assuming.",
      ),
    ],
  },
  {
    id: "what-counts",
    title: "What counts as sealed",
    blocks: [
      p(
        "A product is sealed when it is unopened and complete, in its original factory packaging. A few things that people sometimes call sealed are not:",
      ),
      list(
        [
          strong("A box that has been opened, "),
          "even if every pack inside is still sealed. That is an opened box with sealed packs in it, and it is described that way.",
        ],
        [strong("A box with packs missing. "), "The packs that are left are still sealed packs."],
        [
          strong("A product with its wrap removed. "),
          "Even if nothing inside was touched, without the factory wrap there is no way to show that.",
        ],
        [strong("Anything wrapped again at home. "), "Even with good intentions, it is no longer factory sealed."],
      ),
      p(
        "Damage does not stop something being sealed, but it matters. A torn wrap, a crushed corner or a dent in a tin is the first thing a buyer looks at, because on sealed product the packaging is the condition.",
      ),
    ],
  },
  {
    id: "resealing",
    title: "Shrink wrap and resealing",
    blocks: [
      p(
        "Because collectors want sealed product to be unopened, some people reseal packs and boxes after searching them for the best cards. Others rewrap empty or swapped boxes. It is one reason buyers look closely at the wrap.",
      ),
      p("Things that are worth a second look:"),
      list(
        ["Wrap that is loose, baggy, cloudy or wrinkled where it should be tight and clear."],
        ["Seams or folds in the wrap in odd places, or that look melted or messy."],
        ["Pack crimps at the top or bottom that look flattened, uneven, glued or different from the other packs."],
        ["A pack that feels open at a seam, or that looks wider or flatter than the others."],
        ["Wrap missing any printing or logo that the same product usually has."],
      ),
      p(
        "None of these proves a product was tampered with, and a good reseal can be hard to spot. That is why it helps to say where and when you got something, if you know.",
      ),
      p(strong("Please do not open or unwrap anything to check it. "), "Once the seal is broken it cannot be put back."),
    ],
  },
  {
    id: "looking-after",
    title: "Keeping sealed product sealed",
    blocks: [
      list(
        ["Store it somewhere dry, out of the sun and at room temperature."],
        ["Do not stack heavy things on boxes, and keep corners from being knocked."],
        ["Never put tape, stickers or price labels on the factory wrap."],
      ),
      p(
        "Found sealed packs in an old collection? Leave them closed and set them aside. ",
        link("Found your old Pokémon cards? Start here", OLD_CARDS),
        " explains the rest, and ",
        link("how to store, pack and ship Pokémon cards", `${STORE}#graded-sealed`),
        " covers packing sealed product for the post.",
      ),
    ],
  },
  {
    id: "photos",
    title: "Photographing sealed product for the sell form",
    blocks: [
      p("Good photos answer most of a buyer's questions before they ask. For each item:"),
      steps(
        ["Use good, even light. Daylight near a window works well. Tilt the item a little so the wrap does not reflect a glare over it."],
        ["Take one photo of the whole front, with the product name and the language easy to read."],
        ["Photograph every side of a box: front, back, both ends, the top and the bottom."],
        ["Take close-ups of the wrap at its seams and corners, and of any tears or dents."],
        ["For loose packs, photograph the front and the back, and close-ups of the crimps at the top and bottom."],
        ["For several items, add one photo of everything together, so it is easy to see how much there is."],
      ),
      p(
        "Keep everything in its wrap while you photograph it. Then put the photos in a shared album or folder that anyone with the link can view, and paste that link into the ",
        link("sell form", SELL),
        ".",
      ),
      p(
        "Japanese sealed product is worth listing separately from English. ",
        link("Japanese Pokémon cards explained", JAPANESE),
        " shows how to tell them apart.",
      ),
    ],
  },
];

/** The closing panel: selling sealed product to PokeCap. Only confirmed facts (see src/config/site.ts). */
export const sell = {
  id: "selling",
  heading: "Selling sealed product to us",
  blocks: [
    p(
      `${facts.name} buys sealed product as well as single cards and graded cards. On the `,
      link("sell form", SELL),
      ", tell us:",
    ),
    list(
      ["What each item is, with its name as printed on the box or pack, and its language."],
      ["How many of each you have."],
      ["Any damage to the wrap or the packaging, and anything you know about where it came from."],
      ["A link to your photos."],
    ),
    p(
      `You can also bring sealed product to our table at a card show, or to a meetup we arrange with you in ${siteConfig.inPerson.meetupArea}. The `,
      link("show schedule", SCHEDULE),
      " lists the dates we have announced. Questions first? ",
      link("Send us a message", CONTACT),
      ".",
    ),
    p(
      "If your items are something we can buy, we make you an offer. You are free to say no, and nothing is agreed until you say yes.",
    ),
  ] satisfies Block[],
} as const;

/** Every section in page order, for the "On this page" list. */
export const sectionOrder: readonly Pick<ContentSection, "id" | "title">[] = [
  ...sections,
  { id: sell.id, title: sell.heading },
];
