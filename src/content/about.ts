import { siteConfig } from "@/config/site";

/**
 * The words on /about, in our own voice.
 *
 * The facts (Ottawa, card shows, meetups, buying cards and collections) come
 * from src/config/site.ts. What the owner told us about the people behind
 * PokeCap: we are a group of five friends, we do this for fun and for the love
 * of the game, and it is about the community. Nothing else about us is
 * invented: no names, ages, years or numbers of shows.
 *
 * TODO(owner): things you might like to add later, all optional:
 * - your first names (or nicknames), to go under the five caps on the page;
 * - how PokeCap started, and when (use `ownerStory` below);
 * - a group photo of the five of you, or of your table at a show. Put it in
 *   public/media/ and tell whoever edits the site; it would replace the five
 *   caps in the "Who we are" section.
 */

/** How many of us there are. The owner confirmed five. */
export const teamSize = 5;

export interface AboutBlock {
  heading: string;
  /** One string per paragraph. */
  paragraphs: readonly string[];
}

/** The line under the page title. */
export const aboutLede = `We are a group of five friends from ${siteConfig.location.city} who love Pokémon cards. We buy cards, vend at card shows and meet collectors around town, for the fun of it and for the love of the game.`;

/** "Who we are", shown next to the five caps. */
export const whoWeAre: AboutBlock = {
  heading: "Who we are",
  paragraphs: [
    `${siteConfig.name} is five of us. We are just a group of kids who love the game, and we get excited every time someone opens a binder in front of us.`,
    "We are not a big company and there is no shop or warehouse behind us. It is the five of us, our cards and a table at the next show.",
  ],
};

/** "Why we do it". */
export const whyWeDoIt: AboutBlock = {
  heading: "Why we do it",
  paragraphs: [
    "Honestly? Because it is fun. We love the game, the art and the hunt for that one card you have been after for ages.",
    "Running PokeCap lets us spend our time doing what we enjoy most: talking cards with people who love them as much as we do.",
  ],
};

/** "The community", shown with the Instagram panel. */
export const community: AboutBlock = {
  heading: "The community is the best part",
  paragraphs: [
    "The people are why we keep coming back. We like meeting collectors at our table, trading stories about the pulls that got away, and helping someone who just found an old binder in a closet work out what they have.",
    `We are proud to be a small part of the card scene in ${siteConfig.location.city}, and we are always happy to see new faces. Bring your cards, your questions or just say hi.`,
  ],
};

/**
 * TODO(owner): tell your story here, in your own words, and it will appear on
 * the About page as its own section: how the five of you met, how PokeCap
 * started and when, and the shows you enjoy most. Replace `null` with
 * something like:
 *
 *   {
 *     heading: "How we started",
 *     paragraphs: ["First paragraph.", "Second paragraph."],
 *   }
 *
 * While this is `null` the page simply leaves the section out.
 */
export const ownerStory: AboutBlock | null = null;

/** Kept as its own name so older imports keep working. */
export type OwnerStory = AboutBlock;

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
    title: "We vend at card shows",
    body: `You will find us behind a table at card shows, and we arrange meetups in ${siteConfig.inPerson.meetupArea}. We sell cards in person only, never through this website.`,
    // Kept short: the button must fit a 320px wide phone without wrapping.
    link: { label: "See the schedule", href: "/schedule" },
  },
];

export interface SellingStep {
  title: string;
  body: string;
}

/** The short version of how selling works, shown on the home page. The full version, with the form, is on /sell. */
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
