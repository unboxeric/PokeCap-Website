import { emailLink, facts } from "./facts";
import { link, list, p, pending, strong, type Block, type ContentSection } from "./rich-text";

/**
 * The words on /privacy.
 *
 * DRAFT. This page describes what the site's code really does with personal
 * information: which outside services it uses and what each one receives.
 * If you add, remove or reconfigure a service, or change what a form asks
 * for, update this file to match.
 *
 * TODO(owner): have this checked against the privacy law that applies to you,
 * then in src/config/site.ts fill in `legal.businessAddress` and
 * `legal.submissionRetention` (how long form submissions are kept) and set
 * `legal.draft` to false.
 */

export interface DataProcessor {
  name: string;
  /** What we use the service for. */
  role: string;
  /** What personal information it receives. */
  receives: string;
  /** The company's own privacy policy. */
  policyUrl: string;
}

/**
 * Every outside company that handles information for the site.
 * Keep this list in step with the "Stack" table in CLAUDE.md.
 */
export const dataProcessors: readonly DataProcessor[] = [
  {
    name: "Supabase",
    role: "Hosts our database.",
    receives:
      "What you send through the contact form and the sell form: your name, your email address and what you wrote. It also holds the vending schedule, which has no personal information in it.",
    policyUrl: "https://supabase.com/privacy",
  },
  {
    name: "Vercel",
    role: "Hosts the website.",
    receives:
      "The requests your browser makes to the site, including your IP address and browser type, as any web host does.",
    policyUrl: "https://vercel.com/legal/privacy-policy",
  },
  {
    name: "Upstash",
    role: "Rate limiting: it counts how often a form is sent, so nobody can flood us with them.",
    receives:
      "A short-lived key made from your IP address, with a count of recent requests. Each count expires by itself, usually within half an hour. It never receives what you typed.",
    policyUrl: "https://upstash.com/trust/privacy.pdf",
  },
  {
    name: "PostHog",
    role: "Analytics: it shows us which pages people use. It is only switched on if you agree.",
    receives:
      "If you allow analytics: the pages you view, the fact that a form was sent (never what you typed into it), and general details about your browser and device. Nothing if you do not.",
    policyUrl: "https://posthog.com/privacy",
  },
  {
    name: "Sentry",
    role: "Error reports: it tells us when something on the site breaks.",
    receives:
      "Technical details about the error, such as the page address, your browser type and what the code was doing at the time. Reports are set up to leave personal details out: no names, no email addresses and nothing you typed into a form.",
    policyUrl: "https://sentry.io/privacy/",
  },
  {
    name: "Clerk",
    role: `Runs sign-in for the people who run ${facts.name}. Visitors never sign in.`,
    receives:
      "Nothing about visitors. For the owner and any staff they invite, it holds their email address, their sign-in details and the cookies that keep them signed in.",
    policyUrl: "https://clerk.com/legal/privacy",
  },
];

const addressBlock: Block = facts.businessAddress
  ? p(`Our postal address is ${facts.businessAddress}.`)
  : pending("the postal address of the business.");

const retentionBlocks: Block[] = facts.submissionRetention
  ? [p(`We keep what you send through the forms for ${facts.submissionRetention}, and then delete it.`)]
  : [
      p("We keep what you send through the forms for as long as we need it to deal with your request."),
      pending("exactly how long a form submission is kept before it is deleted."),
    ];

/** Shown before the list of companies. */
export const privacyIntroSections: readonly ContentSection[] = [
  {
    id: "short-version",
    title: "The short version",
    blocks: [
      list(
        [
          "The site has two forms. They store your name, your email address and what you wrote, so that we can reply. That is the only personal information we ask for.",
        ],
        [
          "Nothing is sold or paid for on this site, so it never collects card numbers, bank details or any other payment details.",
        ],
        [`Visitors do not have accounts. Only the people who run ${facts.name} sign in.`],
        ["Analytics stays off unless you say yes."],
        ["We do not sell your information or share it for anyone else's marketing."],
        ["You can ask us to delete your details at any time, by email."],
      ),
    ],
  },
  {
    id: "who",
    title: "Who we are",
    blocks: [
      p(
        `${facts.legalName} runs this website and is responsible for the personal information described on this page. `,
        "For anything to do with your privacy, email ",
        emailLink(),
        `. We reply ${facts.responseTime}.`,
      ),
      addressBlock,
    ],
  },
  {
    id: "what-we-collect",
    title: "What we collect, and why",
    blocks: [
      p("It depends on what you do here."),
      list(
        [
          strong("Just reading. "),
          "Nothing is asked of you. Like every website, ours receives your IP address and browser type with each page you open, which our host uses to deliver the site and keep it secure.",
        ],
        [
          strong("Looking at the vending schedule. "),
          "The same as reading any other page. The schedule holds dates and places, not information about visitors.",
        ],
        [
          strong("Sending the contact form. "),
          "We store your name, your email address, the topic you picked and your message, so that we can reply.",
        ],
        [
          strong("Sending the sell form. "),
          "We store your name, your email address and what you tell us about your cards: what kind of collection it is, roughly how many cards, your description, the link to your photos if you add one, and how you would prefer to be paid. If we make you an offer, we keep a note of it with your request.",
        ],
        [
          strong("Emailing us. "),
          "If you email us, or we reply to a form by email, those messages sit in our mailbox like any other email.",
        ],
      ),
      p(
        "Please do not put anything sensitive in a form, such as passwords, card numbers or bank details. We never need them here.",
      ),
      p(
        "We use what you send only to read your request, reply to it and, if you are selling, work out an offer. We do not use advertising trackers.",
      ),
    ],
  },
  {
    id: "no-payments",
    title: "No payments and no visitor accounts",
    blocks: [
      p(
        `Nothing is bought, sold or paid for through this website. If you sell cards to ${facts.name}, the price and how you are paid are agreed with us directly, by email or in person, and no payment details pass through the site.`,
      ),
      p(
        `Visitors cannot create an account. The sign-in page is only for the owner and any staff they invite, who use it to read form submissions and edit the vending schedule.`,
      ),
    ],
  },
];

export const privacyDetailSections: readonly ContentSection[] = [
  {
    id: "cookies",
    title: "Cookies and storage in your browser",
    blocks: [
      p("Reading the site and sending a form need nothing stored in your browser. The site only keeps:"),
      list(
        [strong("Your analytics choice, "), "so we do not ask you again on every visit."],
        [
          strong("PostHog's analytics cookies, "),
          "only after you agree to analytics. If you say no, or never answer, they are not set.",
        ],
        [strong("Sign-in cookies from Clerk, "), `only for the people who run ${facts.name}, when they sign in.`],
      ),
      p(
        strong("Analytics is off unless you say yes. "),
        "You can change your mind at any time, and the rest of the site works the same either way.",
      ),
    ],
  },
  {
    id: "security",
    title: "Keeping the site and your information safe",
    blocks: [
      list(
        ["The whole site is served over an encrypted connection (HTTPS)."],
        [
          "Form submissions go into a database that only the website's own server can reach. Your browser never talks to the database directly, and only signed-in staff can read what is in it.",
        ],
        [
          "To stop abuse, we count how many forms arrive from each IP address over a few minutes and briefly block any address that sends far too many. Each form also has a hidden field that catches automated spam.",
        ],
        [
          "When something breaks, an error report helps us find and fix it. Those reports are for fixing faults and nothing else, and they leave your personal details out.",
        ],
      ),
      p(
        "No website can promise perfect security. If something ever happens that puts your information at risk, we will tell you and the authorities as the law requires.",
      ),
    ],
  },
  {
    id: "how-long",
    title: "How long we keep it",
    blocks: [
      ...retentionBlocks,
      p(
        "You can ask us to delete your details sooner, and we will, unless the law requires us to keep a record (for example of a purchase we made from you).",
      ),
      p("The rate-limiting counts described above expire by themselves, usually within half an hour."),
    ],
  },
  {
    id: "where-stored",
    title: "Where your information is stored",
    blocks: [
      p(
        "The companies listed above store and process information on their own servers, which may be in a different country from the one you live in, including the United States. Each of them publishes how it protects that information in the policy linked beside its name.",
      ),
    ],
  },
  {
    id: "your-choices",
    title: "Your choices and rights",
    blocks: [
      list(
        [
          strong("See or correct what we hold. "),
          "Email us and we will send you a copy, or fix anything that is wrong.",
        ],
        [
          strong("Have your details deleted. "),
          "Email us from the address you used on the form and we will remove your submission, apart from any record the law requires us to keep.",
        ],
        [strong("Say no to analytics. "), "It stays off unless you turn it on."],
      ),
      p("To use any of these, email ", emailLink(), `. We reply ${facts.responseTime}.`),
      p(
        "Depending on where you live, the law may give you further rights over your personal information, including the right to complain to your local privacy regulator.",
      ),
    ],
  },
  {
    id: "children",
    title: "Children",
    blocks: [
      p(
        "The forms on this site are meant for adults. If you are under the age of majority where you live, please ask a parent or guardian to contact us and to handle any sale for you.",
      ),
    ],
  },
  {
    id: "changes",
    title: "Changes to this policy",
    blocks: [
      p(
        "If we change how we handle personal information, we will update this page and the date at the top. If the change is a big one, we will say so clearly on the site.",
      ),
      p("The ", link("terms", "/terms"), " cover everything else about using the site."),
    ],
  },
];
