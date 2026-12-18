import { emailLink, facts, socialProfiles } from "./facts";
import { link, list, p, pending, strong, type Block, type ContentSection, type Line } from "./rich-text";

/**
 * The words on /privacy.
 *
 * This page describes what the site's code really does with personal
 * information: which outside services it uses and what each one receives.
 * If you add, remove or reconfigure a service, or change what a form asks
 * for, update this file to match.
 *
 * Checked against the code on 2026-12-17: src/lib/forms (what is stored),
 * src/lib/security/rate-limit.ts (5 forms per 10 minutes per address; Upstash
 * keeps each count for about twenty minutes, the fallback until a restart),
 * src/lib/analytics (PostHog uses localStorage, no cookies, only after consent)
 * and src/lib/observability (Sentry reports are scrubbed), src/app/layout.tsx
 * (Vercel Web Analytics), src/lib/notify/owner-notice.ts (the Resend notice
 * carries a name, an email address and an admin link, nothing else),
 * src/components/motion/background-video.tsx (the pause choice, in session
 * storage) and the /admin/data tool.
 *
 * It has not been reviewed by a lawyer. (The business address is deliberately
 * left off the site, and the retention period is set.)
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
      "What you send through the contact form and the sell form: your name, your email address and what you wrote, plus any notes we add, such as an offer we made you. It also holds the vending schedule, which has no personal information in it.",
    policyUrl: "https://supabase.com/privacy",
  },
  {
    name: "Vercel",
    role: "Hosts the website.",
    receives:
      "The requests your browser makes to the site, including your IP address and browser type, as any web host does. It keeps its own short-lived server logs of those requests.",
    policyUrl: "https://vercel.com/legal/privacy-policy",
  },
  {
    name: "Upstash",
    role: "Rate limiting: it counts how often a form is sent, so nobody can flood us with them.",
    receives:
      "A short-lived key made from your IP address, with a count of recent requests. Each count expires by itself, within about twenty minutes. It never receives what you typed. If Upstash is not switched on, the same counting happens in the website's own memory, which is cleared when the website's server restarts, and nothing is sent to Upstash.",
    policyUrl: "https://upstash.com/trust/privacy.pdf",
  },
  {
    name: "PostHog",
    role: "Analytics: it shows us which pages people use. It is only switched on if you agree.",
    receives:
      "If you allow analytics: the pages you view, the links and buttons you click, the fact that a form was sent (never what you typed into it), a random ID that is not linked to your name, and general details about your browser and device. Nothing if you do not. We do not record your screen.",
    policyUrl: "https://posthog.com/privacy",
  },
  {
    name: "Vercel Web Analytics",
    role: "Visit counts: how many people view each page, so we know what is useful.",
    receives:
      "The address of the page you view, the page you came from, your country, and the kind of browser, operating system and device. It uses no cookies and does not identify you: visits are counted with a short-lived value that changes every day. It never receives what you type into a form.",
    policyUrl: "https://vercel.com/legal/privacy-policy",
  },
  {
    name: "Resend",
    role: `Sends us an email to say a form has arrived. This is only switched on if ${facts.name} turns it on; until then nothing is sent to Resend.`,
    receives:
      "When it is on, it handles a short notice email to the owner's own inbox. That email says which form was used and gives your name, your email address and a link to your submission in our admin area. Your message and the details of your cards are not in it. Resend only delivers it; it is not used for anything else, and it never emails visitors.",
    policyUrl: "https://resend.com/legal/privacy-policy",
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

/** The owner chose to leave the address off the site, so nothing is shown while legal.businessAddress is empty. */
const addressBlocks: Block[] = facts.businessAddress ? [p(`Our postal address is ${facts.businessAddress}.`)] : [];

const retentionBlocks: Block[] = facts.submissionRetention
  ? [
      p(`We keep what you send us for ${facts.submissionRetention}.`),
      p(
        "That covers what you send through the forms and the notes we add to it. When the time is up, we delete it from our database: the owner has a data page in the admin area that shows what is stored and clears out anything older than this. Emails in our mailbox are kept on the same timetable.",
      ),
    ]
  : [
      p("We keep what you send through the forms for as long as we need it to deal with your request."),
      pending("exactly how long a form submission is kept before it is deleted."),
    ];

const instagram = socialProfiles().find((profile) => profile.key === "instagram");

/** Only shown while the owner has an Instagram profile link in the config. */
const instagramItems: Line[] = instagram
  ? [
      [
        strong("Our Instagram profile. "),
        "If you follow or message us on ",
        link("Instagram", instagram.href),
        ", Instagram's own rules apply to that, not this page. We only use what you send us there to reply to you.",
      ],
    ]
  : [];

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
        ["Optional analytics stay off unless you say yes. A simple, cookie-free page-view count from Vercel runs either way and never identifies you."],
        ["We do not sell your information or share it for anyone else's marketing."],
        [
          // From the config, so the summary, "How long we keep it" and the footer always give the same period.
          facts.submissionRetention
            ? `We keep what you send us for ${facts.submissionRetention}. You can ask at any time, by email.`
            : "You can ask us to delete what you sent at any time, by email.",
        ],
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
      ...addressBlocks,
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
          "If you email us, or we reply to a form by email, those messages sit in our mailbox like any other email. If email notices are switched on, a short notice with your name and email address is also emailed to our owner's inbox, through Resend (see below).",
        ],
        ...instagramItems,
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
        [strong("Your analytics choice, "), "saved in your browser's local storage so we do not ask you again on every visit."],
        [
          strong("PostHog's random visitor ID, "),
          "kept in local storage (not in a cookie), only after you agree to analytics. If you say no, or never answer, nothing is stored. If you say no later, it is deleted.",
        ],
        [
          strong("Your pause or play choice for the background videos, "),
          "kept in session storage, and only after you press a video's pause or play button. Your browser clears it when you close the tab.",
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
          "To stop abuse, we allow each IP address 5 forms in any 10 minutes, and ask anyone who goes over to wait. Each form also has a hidden field that catches automated spam.",
        ],
        [
          "When something breaks, an error report helps us find and fix it. Those reports are for fixing faults and nothing else, and they are set up to leave your personal details out.",
        ],
      ),
      p(
        "No website can promise perfect security. If something ever happens that puts your information at risk, we will tell you and the authorities as the law requires.",
      ),
    ],
  },
  {
    id: "retention",
    title: "How long we keep it",
    blocks: [
      ...retentionBlocks,
      p(
        "You can ask us to delete your details sooner, and we will, unless the law requires us to keep a record (for example of a purchase we made from you). Email ",
        emailLink(),
        " from the address you used.",
      ),
      p(
        "The rate-limiting counts described above expire by themselves, within about twenty minutes. Without Upstash, they are kept only in the website's own memory, until its server restarts. Our web host and error-reporting service keep their own short-lived technical logs, under their own policies.",
      ),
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
        [strong("Say no to analytics. "), "The optional analytics stay off unless you turn them on. The visit counts from Vercel Web Analytics use no cookies and no personal identifiers, so there is nothing to switch off."],
      ),
      p("To use any of these, email ", emailLink(), `. We reply ${facts.responseTime}.`),
      p(
        "Depending on where you live, the law may give you further rights over your personal information, including the right to complain to your local privacy regulator.",
      ),
    ],
  },
  {
    id: "outside-links",
    title: "Links to other websites",
    blocks: [
      p(
        "Some photo credits on our photo credits page link out to Wikimedia Commons, where the pictures are hosted, and the site may link to a show's own page. We only link to those sites: nothing from them is loaded until you follow a link, and their own privacy rules apply once you are there.",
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
