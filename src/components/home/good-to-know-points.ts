/**
 * The "Good to know" points on the home page.
 *
 * Every sentence is built from a value in src/config/site.ts or from how the
 * site itself works. If a value is missing (null or empty) its point is
 * reworded or left out, so the page never claims something the owner has not
 * confirmed. Pure functions, no React and no "server-only" import.
 */

export type GoodToKnowId = "replies" | "area" | "payment";

export interface GoodToKnowPoint {
  id: GoodToKnowId;
  title: string;
  body: string;
  link: { href: string; label: string };
}

/**
 * The parts of siteConfig used here. Typed loosely on purpose, so editing a
 * value in src/config/site.ts can never cause a type error in this file.
 */
export interface GoodToKnowFacts {
  contact: { responseTime: string | null };
  serviceArea: string | null;
}

const filled = (value: string | null | undefined) => value?.trim() || null;

export function buildGoodToKnow(facts: GoodToKnowFacts): GoodToKnowPoint[] {
  const points: GoodToKnowPoint[] = [];

  const responseTime = filled(facts.contact.responseTime);
  points.push({
    id: "replies",
    title: "We reply by email",
    body: responseTime
      ? `Send the form or a message and we reply ${responseTime}.`
      : "Send the form or a message and we reply by email.",
    link: { href: "/contact", label: "Contact us" },
  });

  const serviceArea = filled(facts.serviceArea);
  if (serviceArea) {
    points.push({
      id: "area",
      title: "Where we deal",
      body: `We work with people in ${serviceArea}. You can also meet us in person at the shows on our schedule.`,
      link: { href: "/schedule", label: "Vending schedule" },
    });
  }

  points.push({
    id: "payment",
    title: "Nothing is paid on this website",
    body: "There is no checkout here. Every deal is agreed with us directly, by email or at a show, and nothing is agreed until you say yes.",
    link: { href: "/faq", label: "Read the questions" },
  });

  return points;
}
