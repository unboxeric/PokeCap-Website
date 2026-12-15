import { categoryLabels, type CardElement, type ProductCategory } from "@/lib/catalog/types";
import { facts } from "./facts";

/**
 * The words on /about.
 *
 * Everything here comes from src/config/site.ts or from how the shop itself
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
 * into collecting, when and why you started PokeCap, and what you look for in
 * a card. Replace `null` with something like:
 *
 *   {
 *     heading: "Who is behind PokeCap",
 *     paragraphs: ["First paragraph.", "Second paragraph."],
 *   }
 *
 * While this is `null` the page simply leaves the section out.
 */
export const ownerStory: OwnerStory | null = null;

export interface AboutCategory {
  category: ProductCategory;
  label: string;
  href: string;
  blurb: string;
  /** Picks the colour of the generated illustration. */
  element: CardElement;
}

/** What the shop sells: the same four groups the shop is organised in. */
export const aboutCategories: readonly AboutCategory[] = [
  {
    category: "singles",
    label: categoryLabels.singles,
    href: "/shop?category=singles",
    blurb: "Individual cards, each listed with its set, number and a condition grade.",
    element: "lightning",
  },
  {
    category: "sealed",
    label: categoryLabels.sealed,
    href: "/shop?category=sealed",
    blurb: "Packs, boxes and other product, sold unopened in its factory wrap.",
    element: "water",
  },
  {
    category: "graded",
    label: categoryLabels.graded,
    href: "/shop?category=graded",
    blurb: "Cards graded and sealed in a case by a grading company, listed with the company and grade.",
    element: "fire",
  },
  {
    category: "accessories",
    label: categoryLabels.accessories,
    href: "/shop?category=accessories",
    blurb: "Sleeves and other supplies for looking after a collection.",
    element: "grass",
  },
];

export interface HandlingPoint {
  id: "graded" | "packed" | "tracked" | "paid";
  title: string;
  body: string;
  /** Optional "read more" link. */
  link?: { label: string; href: string };
}

/** How a card is handled from listing to letterbox. Each point restates a fact from the config or the code. */
export const handlingPoints: readonly HandlingPoint[] = [
  {
    id: "graded",
    title: "Graded before it is listed",
    body: "Each single card is given a condition grade, from Near Mint down to Damaged, and the listing says which. Graded slabs keep the grade their grading company gave them.",
    link: { label: "What the grades mean", href: "/condition-guide" },
  },
  {
    id: "packed",
    title: "Sleeved and top-loaded",
    body: `${facts.packing} The sleeve protects the surface, and the rigid top loader stops the card bending in the post.`,
  },
  {
    id: "tracked",
    title: "Tracked to your door",
    body: `We ship to ${facts.shipsTo}, always with tracking${
      facts.freeShippingOver ? `, and orders of ${facts.freeShippingOver} or more ship free` : ""
    }.`,
    link: { label: "Shipping and returns", href: "/shipping-returns" },
  },
  {
    id: "paid",
    title: "Paid for safely",
    body: "Payment goes through Stripe's own secure page, so your card details never touch our servers.",
    link: { label: "How we handle your information", href: "/privacy" },
  },
];
