/** One entry on the vending schedule: a show, market or shop where PokeCap has a table. */
export interface VendingEvent {
  id: string;
  title: string;
  venue: string | null;
  city: string | null;
  /** Calendar dates as YYYY-MM-DD. They are days, not moments, so they carry no time zone. */
  startsOn: string;
  /** Null for a one-day event. */
  endsOn: string | null;
  /** Free text such as "10am to 4pm". */
  hours: string | null;
  details: string | null;
  /** An https link to the event's own page, or null. */
  link: string | null;
}

/** What the admin area sees: the same, plus whether visitors can see it yet. */
export interface AdminVendingEvent extends VendingEvent {
  published: boolean;
}

/** Limits that mirror the CHECK constraints in supabase/migrations/20261215000300_vending_schedule.sql. */
export const EVENT_LIMITS = {
  title: 120,
  venue: 160,
  city: 120,
  hours: 120,
  details: 1000,
  link: 500,
} as const;
