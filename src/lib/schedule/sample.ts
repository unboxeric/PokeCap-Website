import type { AdminVendingEvent } from "./types";

/**
 * Sample schedule entries for the local development preview ONLY
 * (see isDevPreview in src/lib/env.server.ts). They are obviously made up and
 * are never shown on the real site: with no database connected, the real site
 * says that no dates have been announced.
 */
export function sampleEvents(today: string): AdminVendingEvent[] {
  const day = (offset: number) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  return [
    {
      id: "00000000-0000-4000-8000-000000000001",
      title: "Sample card show (example)",
      venue: "Example Community Centre",
      city: "Sample City",
      startsOn: day(9),
      endsOn: null,
      hours: "10am to 4pm",
      details: "Sample entry. Bring cards you would like an offer on.",
      link: "https://example.com/",
      published: true,
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      title: "Sample collectors weekend (example)",
      venue: "Example Convention Hall",
      city: "Sample City",
      startsOn: day(30),
      endsOn: day(31),
      hours: null,
      details: null,
      link: null,
      published: true,
    },
    {
      id: "00000000-0000-4000-8000-000000000003",
      title: "Sample draft entry (example)",
      venue: null,
      city: null,
      startsOn: day(60),
      endsOn: null,
      hours: null,
      details: "Drafts are only visible in the admin area.",
      link: null,
      published: false,
    },
  ];
}
