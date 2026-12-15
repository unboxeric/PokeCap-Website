import { addDays } from "./weekly";
import type { MessageStatus, SubmissionStatus } from "./statuses";
import type { AdminMessage, AdminSellRequest } from "./types";

/**
 * Made-up sell requests and messages for the local development preview ONLY
 * (see isDevPreview in src/lib/env.server.ts). Every person here is fictional
 * and every address ends in example.com, which can never receive mail. The
 * real site never shows these: with no database connected it shows nothing.
 *
 * Everything is worked out from `today`, so the same day always gives the
 * same rows. Pure functions, no "server-only" import.
 */

/** A fixed, obviously artificial id: the last block counts up. */
function sampleId(group: 1 | 2, index: number): string {
  return `00000000-0000-4000-8000-${String(group)}${String(index + 1).padStart(11, "0")}`;
}

/** A timestamp on the day `daysAgo` before today, in the middle of the working day. */
function sampleTime(today: string, daysAgo: number, hour: number): string {
  return `${addDays(today, -daysAgo)}T${String(14 + (hour % 8)).padStart(2, "0")}:15:00.000Z`;
}

/* ------------------------------- sell requests ------------------------------- */

/** How many sample requests arrived in each of the last twelve weeks, oldest first. */
const REQUESTS_PER_WEEK = [1, 2, 0, 3, 2, 4, 1, 3, 5, 2, 4, 3] as const;

const SELL_TEMPLATES = [
  {
    collectionType: "singles",
    estimatedCount: 240,
    description:
      "Sample entry. A binder of single cards from the last few sets, mostly near mint, with about twenty holos in sleeves.",
    photoLink: "https://example.com/sample-album-one",
    preferredPayout: "sent",
  },
  {
    collectionType: "sealed",
    estimatedCount: 12,
    description:
      "Sample entry. Twelve sealed booster boxes, kept in a cupboard since I bought them.\nHappy to send photos of each one.",
    photoLink: null,
    preferredPayout: "in_person",
  },
  {
    collectionType: "mixed",
    estimatedCount: 3500,
    description:
      "Sample entry. My childhood collection: three shoeboxes of loose cards, two tins and a folder. Condition is mixed.",
    photoLink: "https://example.com/sample-album-two",
    preferredPayout: "undecided",
  },
  {
    collectionType: "graded",
    estimatedCount: 8,
    description: "Sample entry. Eight graded cards in slabs. I can list the grades in a reply.",
    photoLink: "https://example.com/sample-slabs",
    preferredPayout: "sent",
  },
  {
    collectionType: "other",
    estimatedCount: 40,
    // Angle brackets on purpose: what people type is always shown as plain text, never as a web page.
    description:
      "Sample entry with <b>angle brackets</b> & symbols, to show that what people type is shown exactly as typed.",
    // Not https on purpose: the admin area shows this as text, not as a link.
    photoLink: "http://example.com/not-a-secure-link",
    preferredPayout: "undecided",
  },
] as const;

/** Newest requests are new; older ones have moved along. */
const STATUS_BY_AGE: readonly SubmissionStatus[] = [
  "new",
  "new",
  "new",
  "reviewing",
  "reviewing",
  "offer_sent",
  "offer_sent",
  "accepted",
  "declined",
  "completed",
];

/** Thirty sample sell requests spread over the last twelve weeks, newest first. */
export function sampleSellRequests(today: string): AdminSellRequest[] {
  const requests: AdminSellRequest[] = [];
  const weeks = REQUESTS_PER_WEEK.length;

  // Walk from the newest week back, so index 0 is the newest request.
  for (let week = weeks - 1; week >= 0; week -= 1) {
    const weeksAgo = weeks - 1 - week;
    for (let slot = 0; slot < REQUESTS_PER_WEEK[week]!; slot += 1) {
      const index = requests.length;
      const template = SELL_TEMPLATES[index % SELL_TEMPLATES.length]!;
      const status = STATUS_BY_AGE[Math.min(index, STATUS_BY_AGE.length - 1)]!;
      const number = String(index + 1).padStart(2, "0");
      const createdAt = sampleTime(today, weeksAgo * 7 + ((slot * 2) % 7), index);
      const hasOffer = status === "offer_sent" || status === "accepted" || status === "completed";

      requests.push({
        id: sampleId(1, index),
        name: `Sample Seller ${number} (example)`,
        email: `seller${number}@example.com`,
        collectionType: template.collectionType,
        estimatedCount: template.estimatedCount,
        description: template.description,
        photoLink: template.photoLink,
        preferredPayout: template.preferredPayout,
        status,
        offerCents: hasOffer ? 5000 + ((index * 3700) % 40000) : null,
        adminNotes: hasOffer ? "Sample note. Only you can see notes; they are never shown on the website." : null,
        createdAt,
        updatedAt: createdAt,
      });
    }
  }
  return requests;
}

/* ---------------------------------- messages --------------------------------- */

const MESSAGE_TEMPLATES: readonly { topic: string; message: string; status: MessageStatus; daysAgo: number }[] = [
  {
    topic: "show",
    message:
      "Sample message. Will you be at the sample card show next weekend? I would like to bring a binder for you to look at.",
    status: "new",
    daysAgo: 0,
  },
  {
    topic: "selling",
    message: "Sample message. Do you buy cards in other languages as well?\n\nI have a small Japanese collection.",
    status: "new",
    daysAgo: 1,
  },
  {
    topic: "general",
    message: "Sample message with <i>angle brackets</i>, to show that messages are always shown as plain text.",
    status: "new",
    daysAgo: 3,
  },
  {
    topic: "selling",
    message: "Sample message. I sent the sell form last week and wanted to add that two of the boxes are opened.",
    status: "read",
    daysAgo: 6,
  },
  {
    topic: "other",
    message: "Sample message. Thanks for the quick reply at the weekend, the offer was fair.",
    status: "read",
    daysAgo: 11,
  },
  {
    topic: "general",
    message: "Sample message. What does lightly played mean on your condition guide?",
    status: "archived",
    daysAgo: 19,
  },
  {
    topic: "show",
    message: "Sample message. Is there parking at the venue?",
    status: "archived",
    daysAgo: 33,
  },
];

/** Seven sample messages, newest first. */
export function sampleMessages(today: string): AdminMessage[] {
  return MESSAGE_TEMPLATES.map((template, index) => {
    const number = String(index + 1).padStart(2, "0");
    return {
      id: sampleId(2, index),
      name: `Sample Visitor ${number} (example)`,
      email: `visitor${number}@example.com`,
      topic: template.topic,
      message: template.message,
      status: template.status,
      createdAt: sampleTime(today, template.daysAgo, index),
    };
  });
}
