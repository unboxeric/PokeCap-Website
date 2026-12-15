import { CONDITION_ORDER, conditionSummaries } from "@/lib/catalog/conditions";
import { conditionLabels } from "@/lib/catalog/types";
import { features } from "@/lib/env";
import { plural } from "@/lib/utils";
import { emailLink, facts } from "./facts";
import { blocksToPlainText, link, list, p, steps, strong, type Block, type Line } from "./rich-text";

/**
 * The questions and answers on /faq.
 *
 * Every answer is written from values in src/config/site.ts (through
 * ./facts.ts) or from what the site itself really does. Where the owner has
 * not confirmed something yet (returns window, how cards are checked), the
 * answer says so plainly instead of inventing a promise.
 *
 * To add a question: add an item to the right group below. `id` must be
 * unique, lowercase and hyphenated; it is used in the page address
 * (/faq#your-id) and by the accordion.
 */

export interface FaqItem {
  id: string;
  question: string;
  answer: readonly Block[];
}

export interface FaqGroup {
  id: string;
  title: string;
  items: readonly FaqItem[];
}

const { email, responseTime, shippingRows, freeShippingOver } = facts;
const [letterRate, parcelRate] = shippingRows;

/** Shown while the shop is in preview mode, so nobody goes looking for a pay button that is not there yet. */
const checkoutClosedNote: Block[] = features.checkoutOpen
  ? []
  : [
      p(
        strong("Checkout is not open yet."),
        " The shop is in preview for now, so you can browse and fill your cart, and pay once checkout opens.",
      ),
    ];

const returnsWindowAnswer: Block[] =
  facts.returnsWindowDays === null
    ? [
        p(
          "We are still finalising how long the returns window is, and we will publish it on the ",
          link("shipping and returns page", "/shipping-returns#returns"),
          " as soon as it is settled.",
        ),
        p(
          "In the meantime, if something is wrong with your order, email ",
          emailLink(),
          " with your order number and we will sort it out with you.",
        ),
      ]
    : [
        p(
          `Yes. Email us within ${plural(facts.returnsWindowDays, "day")} of your order being delivered and we will tell you how to send it back. `,
          "Items need to come back in the condition they were sent in.",
        ),
        p("The full details are on the ", link("shipping and returns page", "/shipping-returns#returns"), "."),
      ];

const authenticityAnswer: Block[] = [
  ...(facts.authenticity ? [p(facts.authenticity)] : []),
  p(
    "For graded slabs, the listing shows the grading company, the grade and, when we have it, the certification number, so you can look the slab up on the grading company's own website.",
  ),
  p(
    "If a card you buy from us turns out not to be what the listing said, email ",
    emailLink(),
    " with your order number and photos, and we will sort it out with you.",
  ),
];

export const faqGroups: readonly FaqGroup[] = [
  {
    id: "ordering",
    title: "Ordering and paying",
    items: [
      {
        id: "how-to-order",
        question: "How do I place an order?",
        answer: [
          steps(
            ["Find what you want in the ", link("shop", "/shop"), " and add it to your cart."],
            ["Open your cart and check the items, the quantities and the shipping price."],
            ["Go to checkout. Payment is taken on a secure page run by Stripe, where you enter your address and pay."],
          ),
          ...checkoutClosedNote,
        ],
      },
      {
        id: "payment",
        question: "How do I pay, and is it safe?",
        answer: [
          p(
            "Payments are handled by Stripe. You pay on Stripe's own checkout page, which shows the payment methods available to you.",
          ),
          p(
            `Your card details go straight to Stripe. They never touch ${facts.name}'s servers, and we cannot see or store them.`,
          ),
        ],
      },
      {
        id: "currency",
        question: "What currency are prices in?",
        answer: [
          p(
            `Every price on the site is in ${facts.currencyLabel}. The checkout page shows the full total, including shipping and any tax, before you pay.`,
          ),
        ],
      },
      {
        id: "account-needed",
        question: "Do I need an account to buy?",
        answer: [
          p("No. You can check out as a guest with just your email address."),
          p(
            "An account is optional. With one you can see your past orders and their tracking, keep a wishlist, and follow any cards you have offered to sell us.",
          ),
        ],
      },
      {
        id: "stock",
        question: "Is something in my cart reserved for me?",
        answer: [
          p("Not until you start paying. Putting a card in your cart does not hold it, so someone else can still buy it."),
          p(
            `When you go to checkout, the items are held for you for up to ${plural(facts.reservationMinutes, "minute")} while you pay. If the payment is not finished in that time, they go back on sale.`,
          ),
        ],
      },
      {
        id: "quantity",
        question: "How many copies of one card can I buy?",
        answer: [
          p(
            `Up to ${facts.maxPerListing} of the same listing in one order, or however many we have in stock if that is fewer. For many single cards we only have one copy.`,
          ),
        ],
      },
      {
        id: "change-order",
        question: "Can I change or cancel an order after paying?",
        answer: [
          p(
            "Email ",
            emailLink(),
            " as soon as you can, with your order number (it starts with PC-). If the order has not been posted yet, we will tell you what we can do.",
          ),
        ],
      },
    ],
  },
  {
    id: "condition",
    title: "Card condition",
    items: [
      {
        id: "condition-grades",
        question: "What do NM, LP, MP, HP and DMG mean?",
        answer: [
          p("They are the condition grades we give single cards, from the least wear to the most:"),
          list(
            ...CONDITION_ORDER.map(
              (code): Line => [strong(`${conditionLabels[code]} (${code}): `), conditionSummaries[code]],
            ),
          ),
          p("The ", link("condition guide", "/condition-guide"), " goes through each grade in detail."),
        ],
      },
      {
        id: "photos",
        question: "Is the picture on a listing the exact card I will get?",
        answer: [
          p(
            "When a listing has photos, they are photos for that listing. When it does not, the site shows a drawn placeholder instead: a coloured illustration with the card's name on it, which is not a picture of the card.",
          ),
          p(
            "Either way, the condition grade and the description tell you what to expect. If you would like to see the exact card first, ",
            link("send us a message", "/contact"),
            " and ask.",
          ),
        ],
      },
      {
        id: "sealed-condition",
        question: "Why does sealed product have no condition grade?",
        answer: [
          p(
            "Sealed product is sold unopened, in the wrap it left the factory in, so there is no card to grade. Condition grades only apply to loose single cards.",
          ),
        ],
      },
    ],
  },
  {
    id: "shipping",
    title: "Shipping",
    items: [
      {
        id: "where",
        question: "Where do you ship?",
        answer: [
          p(`We ship to ${facts.shipsTo}. Checkout does not accept a delivery address anywhere else.`),
        ],
      },
      {
        id: "shipping-cost",
        question: "How much is shipping?",
        answer: [
          list(
            [strong(`${letterRate.label}: `), `${letterRate.price}. ${letterRate.appliesTo}.`],
            [strong(`${parcelRate.label}: `), `${parcelRate.price}. ${parcelRate.appliesTo}.`],
            ...(freeShippingOver
              ? [[strong("Free tracked shipping "), `on orders of ${freeShippingOver} or more.`] as Line]
              : []),
          ),
          p("Your cart shows the shipping price for your whole order before you pay."),
        ],
      },
      {
        id: "delivery-time",
        question: "How long does delivery take?",
        answer: [
          p(
            `${letterRate.label} usually takes ${letterRate.delivery}, and ${parcelRate.label.toLowerCase()} usually takes ${parcelRate.delivery}. These are estimates, not guarantees.`,
          ),
          ...(facts.dispatchBusinessDays === null
            ? []
            : [p(`We post orders within ${plural(facts.dispatchBusinessDays, "business day")} of payment.`)]),
        ],
      },
      {
        id: "packing",
        question: "How are cards packed?",
        answer: [
          p(
            `${facts.packing} A sleeve is a thin plastic pocket that protects the surface, and a top loader is a rigid plastic holder that stops the card bending in the post.`,
          ),
        ],
      },
      {
        id: "tracking",
        question: "How do I track my order?",
        answer: [
          p(
            "Every order is sent with tracking. If you ordered while signed in, the tracking number appears on the order in ",
            link("your account", "/account"),
            " once it has been posted.",
          ),
          p("If you checked out as a guest, email ", emailLink(), " with your order number and we will send you the tracking details."),
        ],
      },
    ],
  },
  {
    id: "returns",
    title: "Returns and problems",
    items: [
      {
        id: "returns-window",
        question: "Can I return something?",
        answer: returnsWindowAnswer,
      },
      {
        id: "not-as-described",
        question: "My order arrived damaged, or the card is not as described. What now?",
        answer: [
          p(
            "Email ",
            emailLink(),
            " with your order number and a few clear photos of the item and the packaging. We reply ",
            `${responseTime} and will sort it out with you.`,
          ),
          p("Please keep the packaging until we have replied."),
        ],
      },
    ],
  },
  {
    id: "selling",
    title: "Selling to us",
    items: [
      {
        id: "sell-how",
        question: "Do you buy cards, and how does it work?",
        answer: [
          p("Yes. It works like this:"),
          steps(
            ["Fill in the short form on the ", link("sell your cards page", "/sell"), "."],
            ["We look through your request and email you if we need details or photos."],
            ["If your cards are a fit for the shop, we email you an offer. If they are not, we tell you that too."],
            ["You decide. Nothing is agreed until you say yes."],
          ),
        ],
      },
      {
        id: "sell-what",
        question: "What do you buy?",
        answer: [
          p(
            "The same kinds of things we sell: single cards, sealed product, graded slabs and whole collections. You do not need to list every card. A rough count, a short description and a link to a few photos are enough to start.",
          ),
        ],
      },
      {
        id: "sell-payment",
        question: "How and when do I get paid for my cards?",
        answer: [
          p(
            "That is agreed with you when you accept an offer, together with how the cards get to us. The form lets you say which kind of payout you would prefer.",
          ),
        ],
      },
    ],
  },
  {
    id: "graded",
    title: "Graded cards and authenticity",
    items: [
      {
        id: "what-is-graded",
        question: "What is a graded card, or a slab?",
        answer: [
          p(
            "A graded card has been examined by a card grading company, given a grade out of 10 and sealed in a hard plastic case. Collectors call that case a slab. The label inside the case shows the company, the grade and a certification number.",
          ),
          p("The ", link("condition guide", "/condition-guide#graded"), " explains how slabs differ from loose cards."),
        ],
      },
      {
        id: "who-grades",
        question: `Does ${facts.name} decide the grade on a slab?`,
        answer: [
          p(
            "No. The number on a slab is the grading company's opinion, and we list it exactly as it appears on the label. We do not add a condition grade of our own to graded cards.",
          ),
          p("The condition grades on loose single cards (Near Mint, Lightly Played and so on) are ours."),
        ],
      },
      {
        id: "authenticity",
        question: "How do I know a card is genuine?",
        answer: authenticityAnswer,
      },
      {
        id: "affiliation",
        question: `Is ${facts.name} an official Pokémon shop?`,
        answer: [p(facts.legalNotice)],
      },
    ],
  },
];

/** schema.org FAQPage built from the same answers shown on the page. */
export function faqJsonLd(groups: readonly FaqGroup[] = faqGroups) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((group) =>
      group.items.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: blocksToPlainText(item.answer) },
      })),
    ),
  };
}
