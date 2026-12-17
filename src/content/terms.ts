import { siteConfig } from "@/config/site";
import { emailLink, facts, payoutList, socialProfiles } from "./facts";
import { link, list, p, pending, type Block, type ContentSection } from "./rich-text";

/**
 * The words on /terms.
 *
 * Plain-language terms written around what the site actually is: an
 * information site with a contact form, a "sell us your cards" form and a
 * vending schedule. Nothing is sold or paid for on it. They are written in
 * plain words and have not been reviewed by a lawyer, so they are general
 * terms, not legal advice. Update `legal.lastUpdated` in src/config/site.ts
 * whenever you change them.
 *
 * (The business address is deliberately left off the site.)
 */

const unclearLine = "If anything here is unclear, email us and we will explain it.";

/** The owner chose to leave the address off the site, so nothing is shown while legal.businessAddress is empty. */
const addressBlocks: Block[] = facts.businessAddress ? [p(`Our postal address is ${facts.businessAddress}.`)] : [];

const governingLawBlock: Block = facts.governingLaw
  ? p(
      // legal.governingLaw is a whole phrase ("the laws of ..."), so it follows "governed by" directly.
      `These terms are governed by ${facts.governingLaw}. If you are dealing with us as a consumer, you also keep any protection the law of the place you live gives you.`,
    )
  : pending("which country's or province's law governs these terms.");

export const termsSections: readonly ContentSection[] = [
  {
    id: "about",
    title: "About these terms",
    blocks: [
      p(
        `These are the terms on which ${facts.legalName} ("we", "us") lets you use this website. By using the site or sending us a form, you agree to them.`,
      ),
      p("Questions about anything here? Email ", emailLink(), ` and we will reply ${facts.responseTime}.`),
      ...addressBlocks,
    ],
  },
  {
    id: "the-site",
    title: "What this website is",
    blocks: [
      p(
        `This is an information site. It tells you about ${facts.name}, shows where we are vending next, and gives you two forms: one to offer us your cards and one to send us a message.`,
      ),
      list(
        ["Nothing is listed for sale here, and nothing can be bought or paid for through the site."],
        [
          "The cards, sealed products and graded slabs shown on the pages are examples: drawings, or photographs of the kind of item we mean. They are not our stock, and they carry no price.",
        ],
        ["Visitors do not have accounts. The sign-in page is only for the people who run the site."],
      ),
    ],
  },
  {
    id: "forms",
    title: "Sending us a form",
    blocks: [
      list(
        [
          "A form is a message to us. It is a request, not a contract: sending one does not commit you to anything, and it does not commit us to anything either.",
        ],
        ["Please give your real name and an email address you can read, so that we can reply."],
        ["Describe your cards honestly, and only offer us cards that are yours to sell."],
        [
          "Do not put passwords, card numbers, bank details or other people's personal information in a form. We never need them.",
        ],
        [
          `We read every genuine request and reply ${facts.responseTime}, but we cannot promise to make an offer on everything we are shown.`,
        ],
      ),
      p("What happens to the details you send is explained in the ", link("privacy policy", "/privacy"), "."),
    ],
  },
  {
    id: "offers",
    title: "Offers, and selling cards to us",
    blocks: [
      list(
        [
          "Sending the ",
          link("sell us your cards form", "/sell"),
          " asks us for an offer. It is not an agreement to sell.",
        ],
        [
          "An offer from us is only ever made directly to you, by email or in person. Nothing on this website is an offer, and no price or payout is promised here.",
        ],
        [
          "A sale is agreed only when you have accepted our offer, by email or in person. Until then, either of us can walk away.",
        ],
        [
          facts.payoutMethods
            ? `We pay by ${payoutList(facts.payoutMethods)}, whichever you and we agree on.`
            : "How you are paid is agreed with you at the same time as the offer.",
        ],
        [
          "If your cards are coming by post, who pays the postage is agreed with you by email before anything is sent. How long an offer takes depends on the collection, and we will tell you by email.",
        ],
        [
          facts.minimumCollection
            ? `The smallest collection we will look at is ${facts.minimumCollection}.`
            : "There is no minimum: we are happy to look at a small collection too.",
        ],
        [
          "An offer is based on your description and photos. If the cards turn out to be different, for example in a worse condition, we may change the offer or withdraw it, and you are free to say no to a changed offer.",
        ],
        [
          "Please do not send us cards until we have agreed it with you. We cannot be responsible for cards that are sent to us without that agreement.",
        ],
      ),
      p(
        "The ",
        link("condition guide", "/condition-guide"),
        " explains the condition grades we use when we talk about cards.",
      ),
    ],
  },
  {
    id: "meeting",
    title: "Meeting in person",
    blocks: [
      p(
        `We meet people at card shows and at meetups we arrange in ${siteConfig.inPerson.meetupArea}. Meeting someone is always by agreement, and the details are settled by email or at our table.`,
      ),
      list(
        ["Choose a public, well-lit place for a meetup, and bring a friend if that makes you more comfortable."],
        ["We may ask you to show that you own the cards you are selling, and we may say no to a deal if something does not feel right."],
        ["You can say no, or leave, at any point, and so can we."],
        ["We cannot promise that a meetup will go ahead: either of us may need to cancel, and we will tell you as soon as we can."],
        ["Anything you bring to a meeting stays your responsibility until a sale is agreed and completed."],
      ),
    ],
  },
  {
    id: "buying-from-us",
    title: "Buying from us in person",
    blocks: [
      list(
        ["We sell cards in person, at our table at shows and at arranged meetups. We never sell through this website, and nothing here can be ordered, reserved or paid for."],
        ["Prices and the condition of a card are agreed face to face, when you can see the card. No price on any page of this site binds us, and the site lists no prices."],
        ["A sale is complete when we have agreed it and you have paid. Please look at a card closely before you agree to buy it."],
      ),
    ],
  },
  {
    id: "schedule",
    title: "The vending schedule",
    blocks: [
      list(
        [
          "The ",
          link("vending schedule", "/schedule"),
          " shows where we plan to have a table. We keep it up to date as well as we can.",
        ],
        [
          "Dates, opening hours and venues can change, and a show can be cancelled, sometimes at short notice. Check the schedule again, and the event's own page, before you travel.",
        ],
        ["The shows are run by their organisers, not by us. Entry fees, opening times and rules are theirs to set."],
        [
          "A date on the schedule is not a promise that we will be there, that we will have a particular card, or that we will buy the cards you bring.",
        ],
      ),
    ],
  },
  {
    id: "guides",
    title: "Guides and card information",
    blocks: [
      p(
        "The ",
        link("condition guide", "/condition-guide"),
        ", the questions page and the rest of the site's guidance are general information to help you describe your cards. They are not an appraisal or a valuation, and they are not a grade from a grading company. We decide our own opinion of a card when we see it, and it can differ from yours or from someone else's.",
      ),
    ],
  },
  {
    id: "fair-use",
    title: "Using the site fairly",
    blocks: [
      p("Please do not:"),
      list(
        ["flood the forms with automated or repeated requests (the site limits how fast they can be sent);"],
        ["try to get around the site's security, or reach the admin area or other people's submissions;"],
        ["send us false details, or pretend to be someone else;"],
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
        `The ${facts.name} name and logo, the wording on this site and the illustrations the site draws belong to ${facts.legalName}. Please ask us before you copy them.`,
      ),
      p(
        "The photographs of real cards on the site are examples of the kinds of cards we like to buy. They are not for sale, and the cards in them are the property of their owners and of the companies named above.",
      ),
      // Keep this in step with src/data/product-examples.ts and the /credits page.
      p(
        "Photographs of sealed products come from Wikimedia Commons, where people share them under a free licence. Each one is credited, with its licence, next to the photo and on the ",
        link("photo credits page", "/credits"),
        `. Photographs of graded cards were supplied by ${facts.name}. All of them show the kind of item we mean, not an item we have for sale.`,
      ),
    ],
  },
  {
    id: "links",
    title: "Links to other websites",
    blocks: [
      p(
        `The site links to other websites, such as a show's own page${socialProfiles().length > 0 ? " or our Instagram profile" : ""}. We do not run those sites and are not responsible for what is on them.`,
      ),
    ],
  },
  {
    id: "responsibility",
    title: "Our responsibility to you",
    blocks: [
      list(
        [
          "We take care to keep the information on this site correct, but we cannot promise it is free of mistakes or always up to date.",
        ],
        ["We try to keep the site running, but it may be unavailable now and then, for example during maintenance."],
        [
          "We are not responsible for losses that neither of us could reasonably have expected, such as the cost of travelling to a show whose date changed.",
        ],
        [
          "The site is provided as it is. To the extent the law allows, we are not liable for indirect losses that come from using it, and our responsibility for anything that goes wrong with the site itself is limited to the amount you paid to use it, which is nothing.",
        ],
        [
          "This does not change what happens in a deal between us. If we agree to buy or sell a card in person, what we agreed at that moment is what counts.",
        ],
      ),
      p(
        "Nothing in these terms limits or removes any right the law gives you that cannot legally be limited or removed.",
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
        "We may update these terms from time to time. The date at the top of the page shows when they last changed. The terms that apply to a form you send are the ones on this page on the day you send it.",
      ),
    ],
  },
  {
    id: "privacy",
    title: "Your information",
    blocks: [p("How we handle what you send us is set out in the ", link("privacy policy", "/privacy"), ".")],
  },
  {
    id: "contact",
    title: "Contact us",
    blocks: [
      p("Email ", emailLink(), ` with any question about these terms. We reply ${facts.responseTime}.`),
      p(unclearLine),
    ],
  },
];
