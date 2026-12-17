import { CONDITION_ORDER, conditionSummaries } from "@/lib/cards/conditions";
import { conditionLabels } from "@/lib/cards/types";
import { siteConfig } from "@/config/site";
import { emailLink, facts, payoutList } from "./facts";
import { guidePath } from "./guides/registry";
import { blocksToPlainText, link, list, p, steps, strong, type Block, type Line } from "./rich-text";

/**
 * The questions and answers on /faq.
 *
 * Every answer is written from values in src/config/site.ts (through
 * ./facts.ts) or from what the site itself really does. Where the owner has
 * not confirmed something yet (how you are paid, how long an offer takes, who
 * pays postage), the answer says "we will confirm this by email" instead of
 * inventing a promise. Fill the value in under `selling` in the config and the
 * answer here changes by itself.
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

const SELL = "/sell";
const SCHEDULE = "/schedule";
const GUIDE = "/condition-guide";
const BUY = "/buy";

/** Where PokeCap is based and meets people, from src/config/site.ts. */
const { city, region } = siteConfig.location;
const { meetupArea } = siteConfig.inPerson;

/* ----------------------- answers that depend on the config ----------------------- */

const minimumAnswer: Block[] = facts.minimumCollection
  ? [
      p(
        `We look at collections of ${facts.minimumCollection} or more. If you have fewer cards than that but think one of them is special, `,
        link("ask us anyway", "/contact"),
        ".",
      ),
    ]
  : [
      p(
        "There is no set minimum. Tell us what you have, whether that is one card or several boxes, and we will let you know whether it is something we can make an offer on.",
      ),
    ];

const hearBackAnswer: Block[] = [
  p(`We reply to messages and sell requests ${facts.responseTime}.`),
  facts.offerTime
    ? p(
        `Working out an offer usually takes ${facts.offerTime}. A big collection can take longer, and we will tell you if it does.`,
      )
    : p(
        "How long an offer takes depends on how much there is to look through, so we will confirm this by email when we reply.",
      ),
  p("Heard nothing? Check your spam folder, then email ", emailLink(), "."),
];

const paidAnswer: Block[] = [
  facts.payoutMethods
    ? p(`We pay by ${payoutList(facts.payoutMethods)}. We agree which one with you when you accept an offer.`)
    : p(
        "How you are paid is agreed with you as part of the offer, and we will confirm this by email before you hand over or send us anything.",
      ),
  p(
    "No money changes hands through this website. The forms here never ask for card or bank details, so if a page claiming to be us does, it is not us.",
  ),
];

const postageLine: Line =
  facts.postagePaidBy === "seller"
    ? ["If you post your cards to us, you pay the postage."]
    : facts.postagePaidBy === "pokecap"
      ? ["If you post your cards to us, we cover the postage."]
      : [
          "If the cards are going to be posted, who pays the postage is part of what we agree, and we will confirm this by email.",
        ];

const inPersonAnswer: Block[] = [
  p(
    "Yes. As well as taking requests through the form, we buy cards face to face at our table at shows and at meetups we arrange in ",
    meetupArea,
    ". The ",
    link("vending schedule", SCHEDULE),
    " lists where our table will be next.",
  ),
  ...(facts.inPerson ? [p(strong("Where we meet people: "), facts.inPerson)] : []),
  p(
    "Bringing more than a handful of cards? It helps to ",
    link("send the form", SELL),
    " first, so we know what is coming.",
  ),
];

/* ---------------------------------- the questions ---------------------------------- */

export const faqGroups: readonly FaqGroup[] = [
  {
    id: "selling",
    title: "Selling your cards",
    items: [
      {
        id: "how-selling-works",
        question: `How does selling to ${facts.name} work?`,
        answer: [
          steps(
            ["Fill in the short form on the ", link("sell us your cards page", SELL), "."],
            ["We read it and reply by email. If we need more detail or photos, we ask."],
            ["If your cards are something we can buy, we make you an offer. If they are not, we tell you that too."],
            ["You decide. Nothing is agreed until you say yes."],
          ),
          p(
            "Would you rather do it face to face? ",
            link("You can sell to us at a show", "/faq#sell-in-person"),
            " as well.",
          ),
        ],
      },
      {
        id: "what-we-buy",
        question: "What do you buy?",
        answer: [
          p(
            "Pokémon cards: single cards, sealed product, graded cards and whole collections, whether they live in binders, boxes or a shoebox.",
          ),
          p(
            `We deal with sellers in ${facts.serviceArea}. Not sure whether yours counts? `,
            link("Send the form anyway", SELL),
            " and we will tell you.",
          ),
        ],
      },
      {
        id: "minimum",
        question: "Is there a minimum amount I can sell?",
        answer: minimumAnswer,
      },
      {
        id: "list-every-card",
        question: "Do I have to list every card?",
        answer: [
          p(
            "No. For a big collection, a rough count, the sets or years most of it comes from, and the cards you think are the best are enough to start with. If we need more, we will ask.",
          ),
        ],
      },
      {
        id: "offer",
        // TODO(owner): this describes how card buyers work in general. Reword it if PokeCap does it differently.
        question: "How do you work out an offer?",
        answer: [
          p("Every offer is worked out for the cards in front of us. Three things matter most:"),
          list(
            [strong("Which cards they are. "), "Some cards are wanted by far more collectors than others."],
            [
              strong("Their condition. "),
              "The same card is worth more with less wear. The ",
              link("condition guide", GUIDE),
              " shows how to tell.",
            ],
            [
              strong("What they are selling for at the moment. "),
              "Card values move, so an offer reflects the market on the day we make it.",
            ],
          ),
          p(
            "We do not publish a fixed rate or a percentage, because it depends on the cards. The offer we give you is the actual figure, and you are free to say no to it.",
          ),
        ],
      },
      {
        id: "accept",
        question: "Do I have to accept the offer?",
        answer: [
          p(
            "No. Sending the form is a request, not a commitment, and our offer commits nobody until you accept it. If you say no, that is the end of it.",
          ),
        ],
      },
      {
        id: "hear-back",
        question: "How quickly will I hear back?",
        answer: hearBackAnswer,
      },
      {
        id: "paid",
        question: "How do I get paid?",
        answer: paidAnswer,
      },
      {
        id: "sending-cards",
        question: "How do my cards get to you?",
        answer: [
          p(
            "We agree that with you when you accept an offer: for example handing them over at a show, or posting them.",
          ),
          p(...postageLine),
          p(strong("Please do not send us anything until we have agreed it with you by email.")),
        ],
      },
    ],
  },
  {
    id: "describing",
    title: "Describing your cards",
    items: [
      {
        id: "condition-grades",
        question: "What do NM, LP, MP, HP and DMG mean?",
        answer: [
          p("They are the five condition grades for loose cards, from the least wear to the most:"),
          list(
            ...CONDITION_ORDER.map((code): Line => [
              strong(`${conditionLabels[code]} (${code}): `),
              conditionSummaries[code],
            ]),
          ),
          p("The ", link("condition guide", GUIDE), " goes through each grade in detail, with pictures."),
        ],
      },
      {
        id: "describe-condition",
        question: "How do I describe the condition of my cards?",
        answer: [
          p(
            "Look at four things on the cards that matter most to you: the corners, the edges, the surface, and whether there are any creases or bends. Then pick the grade that fits, or simply say what you see.",
          ),
          p(
            "For a whole collection a rough picture is enough, such as “mostly Lightly Played, a few Damaged”. An honest best guess is all we need.",
          ),
          p("The ", link("condition guide", `${GUIDE}#check`), " walks you through checking a card step by step."),
        ],
      },
      {
        id: "photos",
        question: "Do I need to send photos?",
        answer: [
          p("Photos are optional, but they make it much easier to give you a fair answer. If you add them:"),
          list(
            ["Lay the cards on a plain surface in good, even light. Daylight near a window works well."],
            ["Photograph the front and the back of the cards you think are worth the most."],
            ["For a big collection, a few shots of open binder pages or boxes give us the picture."],
          ),
          p(
            "Put the photos in a shared album or folder that anyone with the link can view, then paste that link into the ",
            link("sell form", SELL),
            ".",
          ),
        ],
      },
      {
        id: "graded-cards",
        question: "Do you buy graded cards?",
        answer: [
          p(
            "Yes. A graded card has been examined by a grading company, given a grade and sealed in a hard plastic case, which collectors call a slab.",
          ),
          p(
            "Tell us the grading company, the grade and the certification number on the label, and leave the card in its case. ",
            link("Graded Pokémon cards explained", guidePath("graded-pokemon-cards")),
            " shows how to read a label, and the ",
            link("condition guide", `${GUIDE}#graded`),
            " explains how slabs differ from loose cards.",
          ),
        ],
      },
    ],
  },
  {
    id: "shows",
    title: "Meeting us in person",
    items: [
      {
        id: "where-based",
        question: "Where are you based?",
        answer: [
          p(
            `In ${city}, ${region}. There is no shop to visit: we meet people at our table at card shows and at meetups we arrange in ${meetupArea}.`,
          ),
        ],
      },
      {
        id: "sell-in-person",
        question: "Can I sell to you in person?",
        answer: inPersonAnswer,
      },
      {
        id: "meet-in-ottawa",
        question: `Can we meet in ${city} instead of at a show?`,
        answer: [
          p(
            `Yes. We arrange meetups in ${meetupArea}. `,
            link("Send the form", SELL),
            " or ",
            link("a message", "/contact"),
            " with what you have, and we will agree a time and place with you by email.",
          ),
        ],
      },
      {
        id: "outside-ottawa",
        question: `Do you buy from people outside ${city}?`,
        answer: [
          p(
            `Yes. We deal with collectors in ${facts.serviceArea}. If we cannot meet in person, we agree by email how your cards get to us.`,
          ),
        ],
      },
      {
        id: "where-next",
        question: "Where will you be next?",
        answer: [
          p(
            "The ",
            link("vending schedule", SCHEDULE),
            " lists the shows and markets where we have a table. If it is empty, no dates have been announced yet.",
          ),
          p(
            "Dates, opening hours and venues can change, sometimes at short notice, so look at the schedule again before you travel.",
          ),
        ],
      },
      {
        id: "buying",
        question: "Can I buy cards from you?",
        answer: [
          p(
            "Yes, in person. We sell cards at our table at shows and at meetups we arrange in ",
            meetupArea,
            ". Not through this website, though: there is no shop here, so no listings, no prices and no checkout. ",
            link("Buying from us", BUY),
            " explains how it works, and the ",
            link("vending schedule", SCHEDULE),
            " shows where our table is next.",
          ),
        ],
      },
    ],
  },
  {
    id: "website",
    title: "Your details and this website",
    items: [
      {
        id: "my-details",
        question: "What happens to the details I put in a form?",
        answer: [
          p(
            "Your name, your email address and what you wrote are stored so that we can read your request and reply to it. We do not sell them or pass them on for anyone's marketing.",
          ),
          p(
            "You can ask us to delete them at any time by emailing ",
            emailLink(),
            ". The ",
            link("privacy page", "/privacy"),
            " has the full picture.",
          ),
        ],
      },
      {
        id: "account",
        question: "Do I need an account?",
        answer: [
          p(
            `No, and you cannot make one. The sign-in page is only for the people who run ${facts.name}. Everything a visitor can do here works without signing in.`,
          ),
        ],
      },
      {
        id: "official",
        question: `Is ${facts.name} an official Pokémon company?`,
        answer: [p(`No. ${facts.legalNotice}`)],
      },
      {
        id: "get-in-touch",
        question: "How do I get in touch?",
        answer: [
          p(
            "Use the ",
            link("contact form", "/contact"),
            " or email ",
            emailLink(),
            `. We reply ${facts.responseTime}.`,
          ),
        ],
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
