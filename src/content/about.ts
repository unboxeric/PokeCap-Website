import { siteConfig } from "@/config/site";
import { facts } from "./facts";

/**
 * The words on /about.
 *
 * Everything here comes from src/config/site.ts or from how the site itself
 * works. Nothing about the people behind PokeCap is invented.
 */

export interface OwnerStory {
  /** Section heading, for example "Who is behind PokeCap". */
  heading: string;
  /** One string per paragraph. */
  paragraphs: readonly string[];
}

/**
 * TODO(owner): tell your story here, in your own words, and it will appear on
 * the About page as its own section. For example: who you are, how you got
 * into collecting, when and why you started PokeCap, and which shows you
 * enjoy most. Replace `null` with something like:
 *
 *   {
 *     heading: "Who is behind PokeCap",
 *     paragraphs: ["First paragraph.", "Second paragraph."],
 *   }
 *
 * While this is `null` the page simply leaves the section out.
 */
export const ownerStory: OwnerStory | null = null;

export interface AboutActivity {
  id: "buying" | "vending";
  title: string;
  body: string;
  link: { label: string; href: string };
}

/** The two things PokeCap does. */
export const aboutActivities: readonly AboutActivity[] = [
  {
    id: "buying",
    title: "We buy cards and collections",
    body: "Single cards, sealed product, graded cards and whole collections. Tell us what you have through the form, or bring it to our table at a show.",
    link: { label: "Sell us your cards", href: "/sell" },
  },
  {
    id: "vending",
    title: `We sell in person in ${siteConfig.location.city}`,
    body: `You will find us behind a table at card shows, and we arrange meetups in ${siteConfig.inPerson.meetupArea}. We sell cards in person only, never through this website. The schedule lists where our table is next.`,
    // Kept short: the button must fit a 320px wide phone without wrapping.
    link: { label: "See the schedule", href: "/schedule" },
  },
];

export interface SellingStep {
  title: string;
  body: string;
}

/** The short version of how selling works. The full version, with the form, is on /sell. */
export const sellingSteps: readonly SellingStep[] = [
  {
    title: "Tell us what you have",
    body: "A rough count, a short description and a link to a few photos are plenty to start with.",
  },
  {
    title: "We take a look",
    body: "We read your request and reply by email. If we need more detail or photos, we ask.",
  },
  {
    title: "We make you an offer",
    body: "If your cards are something we can buy, we tell you what we would pay. If they are not, we tell you that too.",
  },
  {
    title: "You decide",
    body: "Nothing is agreed until you say yes. Say no and that is the end of it.",
  },
];

export interface AboutPromise {
  id: "answer" | "no-obligation" | "no-payments" | "details";
  title: string;
  body: string;
  /** Optional "read more" link. */
  link?: { label: string; href: string };
}

/** What a visitor can rely on. Each point restates how the site and its forms really work. */
export const aboutPromises: readonly AboutPromise[] = [
  {
    id: "answer",
    title: "A straight answer",
    body: `We reply ${facts.responseTime}. If your cards are not something we can buy, we say so instead of leaving you waiting.`,
  },
  {
    id: "no-obligation",
    title: "No obligation",
    body: "Sending a form commits you to nothing. An offer only becomes a deal when you accept it, by email or in person.",
    link: { label: "Read the terms", href: "/terms" },
  },
  {
    id: "no-payments",
    title: "No payments on this site",
    body: "Nothing is bought, sold or paid for here, so the site never asks for card or bank details.",
  },
  {
    id: "details",
    title: "Your details stay with us",
    body: "What you send through a form is used to reply to you. It is not sold or passed on for marketing, and you can ask us to delete it.",
    link: { label: "How we handle your information", href: "/privacy" },
  },
];
