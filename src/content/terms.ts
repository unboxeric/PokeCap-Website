import { plural } from "@/lib/utils";
import { emailLink, facts } from "./facts";
import { link, list, p, pending, type Block, type ContentSection } from "./rich-text";

/**
 * The words on /terms.
 *
 * DRAFT. Plain-language terms written around how the shop actually works
 * (prices from the database, payment through Stripe, a short stock hold at
 * checkout). They are a starting point, not legal advice.
 *
 * TODO(owner): have these checked by someone qualified where you trade, fill
 * in `legal.governingLaw` and `legal.businessAddress` in src/config/site.ts,
 * then set `legal.draft` to false.
 */

const addressBlock: Block[] =
  facts.businessAddress === null
    ? [pending("the postal address of the business.")]
    : [p(`Our postal address is ${facts.businessAddress}.`)];

const governingLawBlock: Block =
  facts.governingLaw === null
    ? pending("which country's or province's law governs these terms.")
    : p(
        `These terms are governed by the law of ${facts.governingLaw}. If you are buying as a consumer, you also keep any protection the law of the place you live gives you.`,
      );

export const termsSections: readonly ContentSection[] = [
  {
    id: "about",
    title: "About these terms",
    blocks: [
      p(
        `These are the terms on which ${facts.legalName} ("we", "us") sells through this website and lets you use it. By placing an order or sending us a form, you agree to them.`,
      ),
      p("Questions about anything here? Email ", emailLink(), ` and we will reply ${facts.responseTime}.`),
      ...addressBlock,
    ],
  },
  {
    id: "ordering",
    title: "Placing an order",
    blocks: [
      list(
        ["A listing on the site is an invitation to buy, not a promise that the item is still available."],
        [
          `When you go to checkout, the items are held for you for up to ${plural(facts.reservationMinutes, "minute")} while you pay. If payment is not completed in that time, the hold ends and the items go back on sale.`,
        ],
        ["Your order is accepted, and a contract between us is made, when your payment has gone through."],
        [
          `You can buy up to ${facts.maxPerListing} of the same listing in one order, or as many as we have in stock if that is fewer.`,
        ],
      ),
      p(
        "Now and then we may have to cancel an order: for example if a price or description was clearly wrong, if the item turns out to be damaged or missing before it is posted, or if a payment looks fraudulent. If we cancel, we will tell you and refund everything you paid for it.",
      ),
    ],
  },
  {
    id: "prices",
    title: "Prices and payment",
    blocks: [
      list(
        [`Prices are in ${facts.currencyLabel}.`],
        ["The checkout page shows the full total, including shipping and any tax, before you pay."],
        ["The price you pay is the price on the listing at the moment you start checkout."],
        [
          "Payment is taken by Stripe on its own secure page. Your card details go straight to Stripe and never touch our servers.",
        ],
      ),
    ],
  },
  {
    id: "listings",
    title: "Descriptions, condition and pictures",
    blocks: [
      list(
        [
          "Single cards are listed with a condition grade. The ",
          link("condition guide", "/condition-guide"),
          " explains what each grade means, and it is the standard a card should be judged against.",
        ],
        [
          "Graded cards are listed with the grading company and the grade on the label. That grade is the grading company's opinion, not ours.",
        ],
        [
          "A listing without photos shows a drawn illustration with the item's name on it. It is a placeholder, not a picture of the item. Ask us if you would like to see photos before you buy.",
        ],
        ["We describe every item as carefully as we can. If we get something wrong, we will put it right."],
      ),
    ],
  },
  {
    id: "delivery-returns",
    title: "Delivery, returns and refunds",
    blocks: [
      p(
        "Where we ship, what it costs, how long it takes and how returns and refunds work are set out on the ",
        link("shipping and returns page", "/shipping-returns"),
        ", which forms part of these terms.",
      ),
    ],
  },
  {
    id: "selling",
    title: "Selling cards to us",
    blocks: [
      list(
        [
          "Sending the ",
          link("sell your cards form", "/sell"),
          " is a request for an offer. It does not commit you to sell, or us to buy.",
        ],
        ["Any offer we make is sent by email. Nothing is agreed until you have accepted it."],
        ["How the cards get to us and how you are paid are agreed with you when you accept an offer."],
        [
          "By offering us cards, you confirm that they are yours to sell and that you have described them honestly. An offer is based on your description, so we may change or withdraw it if the cards turn out to be different.",
        ],
      ),
    ],
  },
  {
    id: "accounts",
    title: "Accounts",
    blocks: [
      list(
        ["You do not need an account to buy. If you make one, keep your sign-in details to yourself."],
        ["You are responsible for what is done through your account, so tell us straight away if you think someone else has used it."],
        ["We may suspend or close an account that is used to break these terms or to harm the shop or other customers."],
      ),
      p("How we handle the information in your account is explained in the ", link("privacy policy", "/privacy"), "."),
    ],
  },
  {
    id: "fair-use",
    title: "Using the site fairly",
    blocks: [
      p("Please do not:"),
      list(
        ["flood the forms, the cart or checkout with automated requests (the site limits how fast these can be used);"],
        ["try to get around the site's security, or reach other people's orders or accounts;"],
        ["give us false details, or place orders you do not intend to pay for;"],
        ["copy the site's content in bulk without asking us first."],
      ),
    ],
  },
  {
    id: "trademarks",
    title: "Trademarks and content",
    blocks: [
      p(facts.legalNotice),
      p(
        `The ${facts.name} name and logo, the wording on this site and the illustrations the site draws for listings belong to ${facts.legalName}.`,
      ),
    ],
  },
  {
    id: "responsibility",
    title: "Our responsibility to you",
    blocks: [
      list(
        ["We are responsible for sending you what you ordered, as it was described."],
        [
          "We are not responsible for delays or failures caused by things outside our control, such as postal strikes, severe weather or customs checks, but we will help you chase a parcel that goes astray.",
        ],
        [
          "We are not responsible for losses that neither of us could reasonably have expected when you placed the order.",
        ],
      ),
      p(
        "Nothing in these terms limits or removes any right you have under consumer law that cannot legally be limited or removed.",
      ),
    ],
  },
  {
    id: "law",
    title: "Which law applies",
    blocks: [governingLawBlock],
  },
  {
    id: "changes",
    title: "Changes to these terms",
    blocks: [
      p(
        "We may update these terms from time to time. The date at the top of the page shows when they last changed. The terms that apply to an order are the ones on this page when you placed it.",
      ),
    ],
  },
];
