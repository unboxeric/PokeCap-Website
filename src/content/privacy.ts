import { emailLink, facts } from "./facts";
import { link, list, p, pending, strong, type Block, type ContentSection } from "./rich-text";

/**
 * The words on /privacy.
 *
 * DRAFT. This page describes what the site's code really does with personal
 * information: which outside services it uses and what each one receives.
 * If you add, remove or reconfigure a service, update this file to match.
 *
 * TODO(owner): have this checked against the privacy law that applies to you,
 * decide how long each kind of record is kept, fill in `legal.businessAddress`
 * in src/config/site.ts, then set `legal.draft` to false.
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
 * Every outside company that handles personal information for the site.
 * Keep this list in step with the "Stack" table in CLAUDE.md.
 */
export const dataProcessors: readonly DataProcessor[] = [
  {
    name: "Stripe",
    role: "Takes payments on its own secure checkout page.",
    receives:
      "Your email address, name, delivery address and payment details, which you type into Stripe's page yourself, plus what you are buying and the total.",
    policyUrl: "https://stripe.com/privacy",
  },
  {
    name: "Clerk",
    role: "Runs sign-in for customer accounts.",
    receives:
      "Your email address and sign-in details if you create an account, and the cookies that keep you signed in. Nothing if you shop as a guest.",
    policyUrl: "https://clerk.com/legal/privacy",
  },
  {
    name: "Supabase",
    role: "Hosts our database.",
    receives:
      "Your orders (email, name, delivery address, items, totals, tracking), your account profile and wishlist, and anything you send through the contact, sell and newsletter forms.",
    policyUrl: "https://supabase.com/privacy",
  },
  {
    name: "Upstash",
    role: "Rate limiting: it counts requests so one visitor cannot flood our forms or checkout.",
    receives:
      "Your IP address (or your account ID when you are signed in), with a count of recent requests. Each count expires by itself within minutes.",
    policyUrl: "https://upstash.com/trust/privacy.pdf",
  },
  {
    name: "PostHog",
    role: "Analytics: it shows us which pages and features people use. Only switched on if you agree.",
    receives:
      "If you allow analytics: the pages you view, actions such as adding to cart, and general details about your browser and device. Nothing if you do not.",
    policyUrl: "https://posthog.com/privacy",
  },
  {
    name: "Sentry",
    role: "Error reports: it tells us when something on the site breaks.",
    receives:
      "Technical details about an error, such as the page address, your browser type, your IP address and what the code was doing at the time.",
    policyUrl: "https://sentry.io/privacy/",
  },
  {
    name: "Vercel",
    role: "Hosts the website.",
    receives:
      "The requests your browser makes to the site, including your IP address and browser type, as any web host does.",
    policyUrl: "https://vercel.com/legal/privacy-policy",
  },
];

const addressBlock: Block =
  facts.businessAddress === null
    ? pending("the postal address of the business.")
    : p(`Our postal address is ${facts.businessAddress}.`);

/** Shown before the list of companies. */
export const privacyIntroSections: readonly ContentSection[] = [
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
      p("We only collect what we need to run the shop. It depends on what you do here."),
      list(
        [
          strong("Just browsing. "),
          "You do not need an account. Like every website, ours receives your IP address and browser type with each page you ask for, which our host uses to deliver the site and keep it secure.",
        ],
        [
          strong("Filling your cart. "),
          "Your cart is saved in your own browser, not on our servers. When you go to checkout, your browser sends us the items and quantities so we can check prices and stock.",
        ],
        [
          strong("Placing an order. "),
          "We keep your email address, name, delivery address, what you bought, what you paid and the tracking details, so we can send your order and help if something goes wrong.",
        ],
        [
          strong("Having an account. "),
          "Accounts are optional. If you make one, we keep your email address, the display name you choose, whether you want marketing emails, your wishlist, and a link to your orders and sell requests.",
        ],
        [
          strong("Contacting us. "),
          "The contact form sends us your name, email address, the topic, your order number if you give one, and your message, so we can reply.",
        ],
        [
          strong("Offering us cards. "),
          "The sell form sends us your name, email address, what kind of collection it is, roughly how many cards, your description, your photo link and the payout you would prefer. We also keep a record of any offer we make you.",
        ],
        [
          strong("Joining the newsletter. "),
          "We keep your email address and which form you signed up on. If you unsubscribe, we record that so we do not email you again.",
        ],
      ),
      p(
        "We do not use advertising trackers, and we do not sell your personal information or share it for anyone else's marketing.",
      ),
    ],
  },
  {
    id: "payments",
    title: "Payments",
    blocks: [
      p(
        `Payments are taken by Stripe on Stripe's own page. ${facts.name} never sees or stores your card number: your card details go straight from your browser to Stripe and never touch our servers.`,
      ),
      p(
        "After you pay, Stripe tells us that the payment went through and gives us your email address, name and delivery address so we can post your order.",
      ),
    ],
  },
];

export const privacyDetailSections: readonly ContentSection[] = [
  {
    id: "cookies",
    title: "Cookies and storage in your browser",
    blocks: [
      p("The site keeps a few things in your browser. Most of them are needed for it to work:"),
      list(
        [strong("Your cart, "), "so it is still there when you come back."],
        [strong("Sign-in cookies "), "from Clerk, only if you sign in to an account."],
        [
          strong("A note of your last order number, "),
          "so reloading the confirmation page does not count the order twice.",
        ],
        [strong("Your analytics choice, "), "so we do not ask you again on every visit."],
      ),
      p(
        strong("Analytics is off unless you say yes. "),
        "PostHog only loads its cookies and starts recording page views after you agree to analytics. If you say no, or never answer, it stays off.",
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
          "Our database only lets a signed-in customer read their own orders, wishlist and requests. Your browser never talks to the database directly.",
        ],
        [
          "To stop abuse, we count how many requests come from each IP address or account over a few minutes and briefly block any that send far too many. Forms also include a hidden field that catches automated spam.",
        ],
        [
          "When something breaks, an error report helps us find and fix it. We use these reports for fixing faults and nothing else.",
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
      p(
        "We keep order records for as long as tax and accounting rules require. Everything else is kept only for as long as we need it for the purpose described above.",
      ),
      pending("the exact time each kind of record is kept before it is deleted."),
      p("You can ask us to delete your information sooner. We will, unless the law requires us to keep it."),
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
        [strong("See or correct what we hold. "), "Email us and we will send you a copy, or fix anything that is wrong."],
        [
          strong("Delete your information or your account. "),
          "Email us and we will remove it, apart from records the law requires us to keep.",
        ],
        [
          strong("Stop marketing emails. "),
          "Change the setting in ",
          link("your account", "/account"),
          ", or email us and we will take you off the list.",
        ],
        [strong("Say no to analytics. "), "It stays off unless you turn it on, and the rest of the site works the same."],
      ),
      p("To use any of these, email ", emailLink(), "."),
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
        "To buy from us you need to be old enough to enter a contract where you live. If you are younger than that, please ask a parent or guardian to place the order and to handle any contact with us.",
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
    ],
  },
];
