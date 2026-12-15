// TODO(owner): please read this guide and correct anything that does not match how you work.
import type { GuideTableData } from "@/components/guides/guide-table";
import { siteConfig } from "@/config/site";
import { facts } from "../facts";
import { link, list, p, steps, strong, type Block, type ContentSection, type Line } from "../rich-text";
import { guidePath } from "./registry";

/**
 * The words of /guides/store-and-ship-pokemon-cards: "How to store, pack and ship Pokémon cards".
 *
 * General card-care advice: sleeves, toploaders and binders, packing one card
 * and a whole collection for the post, graded and sealed items, and carrying
 * cards to a show or a meetup. It names no shop, brand, courier or price.
 *
 * The last section is about sending cards to PokeCap, and it repeats the rule
 * the rest of the site already states: send nothing until it has been agreed
 * by email. Who pays postage comes from `selling.postagePaidBy` in
 * src/config/site.ts. While that is null the page says it is agreed by email;
 * fill it in there and the sentence here changes by itself.
 *
 * The title, description and dates are in ./registry.ts.
 */

const SELL = "/sell";
const SCHEDULE = "/schedule";
const OLD_CARDS = guidePath("old-pokemon-cards");
const SHOW_TIPS = guidePath("card-show-tips");

export const lede =
  "Most damage to cards is avoidable: a bent corner from a loose stack, a scratch from sliding around in a box, a warp from a damp basement. A few simple supplies and a little care prevent nearly all of it, whether the cards are staying in a cupboard, going in the post or coming to a show.";

/** The supplies by name, shown under "Everyday storage". */
export const suppliesTable: GuideTableData = {
  caption: "Card storage supplies and what they are for",
  columns: ["Supply", "What it is", "Good for"],
  rows: [
    [
      "Soft sleeve",
      "A thin, clear plastic pocket, often called a penny sleeve",
      "Every card you care about, as the first layer",
    ],
    ["Toploader", "A rigid plastic holder, open at the top", "Single cards being kept, carried or posted"],
    ["Semi-rigid holder", "A thinner holder that flexes a little", "Posting cards and sending them for grading"],
    ["Binder with pockets", "Pages of clear pockets inside a cover", "Sets and collections you want to look through"],
    ["Card storage box", "A cardboard box sized for rows of cards", "Large numbers of ordinary cards"],
  ],
};

/** Shown under the supplies table. */
export const storageRules: readonly Block[] = [
  list(
    [strong("Sleeve first. "), "A bare card pushed into a toploader can scratch on the way in."],
    [
      strong("Buy supplies made for trading cards. "),
      "Look for ones described as acid-free and free of PVC. The soft vinyl pages from an old photo album or a school binder are the ones to avoid.",
    ],
    [
      strong("In a binder, one card to a pocket. "),
      "Do not overfill it. In a ring binder, keep the pages clear of the rings as you close it, because the cards nearest the rings are the ones that get dented.",
    ],
    [
      strong("In a box, stand the cards upright in rows. "),
      "Snug enough that they cannot slump, loose enough to lift out without forcing.",
    ],
    [strong("No rubber bands, paper clips or tape on cards. "), "Not even for a day."],
    [
      strong("Keep them dry, out of the sun and at room temperature. "),
      "Damp basements, attics and windowsills are the usual culprits. Foil cards in particular curl when the air is very damp or very dry.",
    ],
    [strong("Hold cards by the edges, "), "with clean, dry hands."],
  ),
  p(
    "Found a collection that has not been stored this way? Do not rush to re-house it. ",
    link("Found your old Pokémon cards? Start here", OLD_CARDS),
    " explains what to leave alone.",
  ),
];

/** One sentence on postage, from the config. Mirrors the answer on /faq. */
const postageLine: Line =
  facts.postagePaidBy === "seller"
    ? ["If you post your cards to us, you pay the postage."]
    : facts.postagePaidBy === "pokecap"
      ? ["If you post your cards to us, we cover the postage."]
      : ["Who pays the postage is part of what we agree, and we will confirm that by email."];

export const sections: readonly ContentSection[] = [
  {
    id: "storage",
    title: "Everyday storage",
    blocks: [
      p(
        "The basic rule is a soft layer first, then a stiff one. These are the names you will see where card supplies are sold:",
      ),
    ],
  },
  {
    id: "one-card",
    title: "Packing one card for the post",
    blocks: [
      steps(
        ["Put the card in a soft sleeve."],
        ["Slide the sleeved card into a toploader or a semi-rigid holder."],
        [
          "Close the open end so the card cannot slide out. Use a small resealable bag around the holder, or a strip of low-tack painter's tape across the top with one end folded over as a tab. Tape goes on the holder only, never where it could touch the card.",
        ],
        [
          "Sandwich the holder between two pieces of stiff cardboard a little larger than it is, and tape the cardboard together around the edges.",
        ],
        ["Put the sandwich in a padded envelope that fits it closely, so it cannot slide about."],
        [
          "Seal it and address it clearly. Writing “do not bend” on it does no harm, but it is the cardboard that does the work.",
        ],
      ),
      p(
        "For any card you would be upset to lose, use a service with tracking, and add insurance or a signature if the card warrants it. An ordinary stamped letter has no tracking, and letter-sorting machines are rough on anything stiff.",
      ),
      p("Take a photo of the card, front and back, before you seal the envelope, and keep the receipt."),
    ],
  },
  {
    id: "collection",
    title: "Packing a collection",
    blocks: [
      list(
        [
          strong("Protect the best cards one by one. "),
          "Sleeve and toploader, as above. Then bundle the toploaders in a small bag or a wrap of paper so they cannot rub against each other.",
        ],
        [
          strong("Keep the rest in tight blocks. "),
          "Card storage boxes are ideal. Otherwise make stacks and wrap each one in paper or a small bag. Never put a rubber band straight onto cards.",
        ],
        [
          strong("Fill every gap. "),
          "Cards that can slide arrive with dinged corners. Pack crumpled paper or bubble wrap into the empty space until nothing moves when you tilt the box.",
        ],
        [
          strong("Binders can travel as they are. "),
          "Wrap each one so it cannot fall open and no card can slip out of the top of its pocket.",
        ],
        [
          strong("Use a sturdy outer box, with padding on every side. "),
          "Card storage boxes go inside it. They are not strong enough to post as they are.",
        ],
        [strong("Keep water out. "), "Put the contents in a plastic bag inside the box."],
        [
          strong("Do not make one enormous box. "),
          "Cards are heavy. Two or three medium boxes travel better than one that is hard to lift.",
        ],
      ),
      p(
        "Before you seal the box, take photos of what is going in, and put a note inside with your name and email address in case the label is damaged. Send it tracked, and insured for what it is worth to you. A parcel that crosses a border also needs a customs form.",
      ),
    ],
  },
  {
    id: "graded-sealed",
    title: "Graded cards and sealed product",
    blocks: [
      p(
        "A graded card's case, which collectors call a slab, protects the card inside but is fragile itself. The plastic scratches easily and can crack if it is dropped or squeezed.",
      ),
      list(
        ["Put each slab in its own soft bag, or wrap it in bubble wrap, so that no two cases rub together."],
        ["Pack slabs in a box, not an envelope, with padding on all sides and nothing heavy on top."],
        ["Do not put tape or stickers on the case."],
      ),
      p(
        "With sealed product, such as booster packs and boxes, the packaging is the condition. A torn wrap or a crushed corner is the first thing a buyer notices.",
      ),
      list(
        ["Wrap each item in bubble wrap, and use a box with room for padding all round. Corners take the knocks."],
        ["Never stick tape or a label onto the factory wrap."],
        ["Store sealed product the way you store cards: dry, out of the sun, with nothing heavy stacked on it."],
      ),
    ],
  },
  {
    id: "show-meetup",
    title: "Bringing cards to a show or meetup",
    blocks: [
      p("Cards you carry need less packing than cards you post, but they still get knocked about in a bag."),
      list(
        [
          "Put the cards you most want looked at in toploaders or a binder, and keep them together so they are easy to hand over.",
        ],
        ["Carry the rest in card boxes or binders, inside a bag that closes. Not loose, and not in a pocket."],
        ["Keep the cards you are selling apart from the ones you are keeping. It saves sorting at the table."],
        ["Do not leave cards in a hot car. Heat and damp warp cards, and foil cards curl first."],
        ["A stack of toploaders can take an elastic band. Bare cards cannot."],
      ),
      p(
        `${facts.name} buys cards at its table at card shows, and at meetups we arrange in ${siteConfig.inPerson.meetupArea}. The `,
        link("show schedule", SCHEDULE),
        " lists where our table is next. If it is empty, no dates have been announced yet.",
      ),
      p(
        "Bringing more than a handful of cards? It helps to ",
        link("send the form", SELL),
        " first, so we know what is coming. ",
        link("Your first card show", SHOW_TIPS),
        " covers what to expect on the day.",
      ),
    ],
  },
];

/**
 * The closing panel: getting cards to PokeCap. It repeats the rule the rest of
 * the site states, and promises nothing the config does not confirm.
 */
export const sell = {
  id: "sending",
  heading: "Sending cards to us",
  blocks: [
    p(strong("Please do not send us anything until we have agreed it with you by email.")),
    p(
      "How your cards reach us is agreed with you when you accept an offer: for example handing them over at a show or a meetup, or posting them.",
    ),
    p(...postageLine),
    p(
      "If posting is what we agree, pack the cards as described above and keep your tracking number. Until then, the first step is simply to ",
      link("tell us what you have", SELL),
      ".",
    ),
  ] satisfies Block[],
} as const;
