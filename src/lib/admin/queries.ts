import "server-only";
import { siteConfig } from "@/config/site";
import { isAdminPreview, type AdminSession } from "@/lib/auth/session";
import { todayIn } from "@/lib/schedule/dates";
import { sampleEvents } from "@/lib/schedule/sample";
import type { AdminVendingEvent } from "@/lib/schedule/types";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { PAGE_SIZE, pageCountFor, paginate } from "./paging";
import { sampleMessages, sampleSellRequests } from "./sample";
import { groupEvents, type EventGroups } from "./schedule-groups";
import { isMessageStatus, isSubmissionStatus, type MessageStatus, type SubmissionStatus } from "./statuses";
import { previewOf } from "./text";
import type {
  AdminMessage,
  AdminMessageSummary,
  AdminSellRequest,
  AdminSellRequestSummary,
  DataSource,
  Page,
} from "./types";
import { CHART_WEEKS, addDays, countByWeek, startOfDayIn, weekWindows, windowBounds, type WeekPoint } from "./weekly";

/**
 * Everything the admin pages read.
 *
 * Rules that hold for every function here:
 *   - It takes the AdminSession returned by adminPage() (./guard.ts) as its
 *     first argument and refuses to run without one, so a page cannot read
 *     data without having checked who is asking first.
 *   - It is never cached (no "use cache"): the owner always sees what is in
 *     the database right now. Call it inside <Suspense>.
 *   - It names the columns it wants and hands back picked, renamed fields,
 *     never raw rows.
 *   - With no database connected it returns the sample rows in the local
 *     preview and nothing at all otherwise, and says which in `source`.
 *   - A failed read is logged (error code and short message only) and then
 *     thrown, which shows src/app/admin/error.tsx.
 */

/** Where this deployment's admin data comes from. */
export function dataSource(): DataSource {
  if (isAdminPreview()) return "sample";
  return getAdminSupabase() ? "database" : "none";
}

/** Thrown after a failed read has been logged. Carries no details on purpose. */
export class AdminReadError extends Error {
  constructor(what: string) {
    super(`Could not load ${what}.`);
    this.name = "AdminReadError";
  }
}

function fail(what: string, error: { code?: string; message?: string }): never {
  // Only the error code and its short message: the "details" of a database error can quote a row.
  console.error(`[admin] could not load ${what}`, { code: error.code, message: error.message });
  throw new AdminReadError(what);
}

/**
 * A second, cheap check that the caller really holds an admin session. Pages
 * get theirs from adminPage(); this catches a mistake such as passing
 * something else along.
 */
function mustBeAdmin(admin: AdminSession): void {
  if (!admin || admin.isAdmin !== true || !admin.userId) throw new AdminReadError("this page (no admin session)");
}

function today(): string {
  return todayIn(siteConfig.timeZone);
}

/* ------------------------------ vending schedule ------------------------------ */

const EVENT_COLUMNS = "id, title, venue, city, starts_on, ends_on, hours, details, link, published";
/** Far more than a small business enters in years; a guard against an endless list. */
const EVENT_LIMIT = 500;

interface EventRow {
  id: string;
  title: string;
  venue: string | null;
  city: string | null;
  starts_on: string;
  ends_on: string | null;
  hours: string | null;
  details: string | null;
  link: string | null;
  published: boolean;
}

function toAdminEvent(row: EventRow): AdminVendingEvent {
  return {
    id: row.id,
    title: row.title,
    venue: row.venue,
    city: row.city,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    hours: row.hours,
    details: row.details,
    link: row.link,
    published: Boolean(row.published),
  };
}

export interface AdminSchedule extends EventGroups {
  source: DataSource;
  /** Today's date (YYYY-MM-DD) in the business time zone. */
  today: string;
}

export async function listEvents(admin: AdminSession): Promise<AdminSchedule> {
  mustBeAdmin(admin);
  const day = today();
  const source = dataSource();
  if (source === "sample") return { source, today: day, ...groupEvents(sampleEvents(day), day) };

  const supabase = getAdminSupabase();
  if (!supabase) return { source: "none", today: day, upcoming: [], drafts: [], past: [] };

  const { data, error } = await supabase
    .from("vending_events")
    .select(EVENT_COLUMNS)
    .order("starts_on", { ascending: false })
    .limit(EVENT_LIMIT);
  if (error) fail("the vending schedule", error);

  return { source, today: day, ...groupEvents((data as EventRow[]).map(toAdminEvent), day) };
}

export async function getEvent(admin: AdminSession, id: string): Promise<AdminVendingEvent | null> {
  mustBeAdmin(admin);
  if (dataSource() === "sample") return sampleEvents(today()).find((event) => event.id === id) ?? null;

  const supabase = getAdminSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase.from("vending_events").select(EVENT_COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("that schedule entry", error);
  return data ? toAdminEvent(data as EventRow) : null;
}

/* -------------------------------- sell requests ------------------------------- */

const SELL_LIST_COLUMNS = "id, name, collection_type, estimated_count, status, created_at";
const SELL_COLUMNS =
  "id, name, email, collection_type, estimated_count, description, photo_links, preferred_payout, status, offer_cents, admin_notes, created_at, updated_at";

interface SellRow {
  id: string;
  name: string;
  email: string;
  collection_type: string;
  estimated_count: number | null;
  description: string;
  photo_links: string | null;
  preferred_payout: string | null;
  status: string;
  offer_cents: number | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

type SellListRow = Pick<SellRow, "id" | "name" | "collection_type" | "estimated_count" | "status" | "created_at">;

/** A status this code does not know (a newer database, say) is shown as "new" rather than breaking the page. */
function submissionStatus(value: string): SubmissionStatus {
  return isSubmissionStatus(value) ? value : "new";
}

function toSellSummary(row: SellListRow): AdminSellRequestSummary {
  return {
    id: row.id,
    name: row.name,
    collectionType: row.collection_type,
    estimatedCount: row.estimated_count,
    status: submissionStatus(row.status),
    createdAt: row.created_at,
  };
}

function toSellRequest(row: SellRow): AdminSellRequest {
  return {
    ...toSellSummary(row),
    email: row.email,
    description: row.description,
    photoLink: row.photo_links,
    preferredPayout: row.preferred_payout,
    offerCents: row.offer_cents,
    adminNotes: row.admin_notes,
    updatedAt: row.updated_at,
  };
}

/** PostgREST's answer when a page number is past the end of the list. */
const RANGE_NOT_SATISFIABLE = "PGRST103";

export interface ListOptions<Status extends string> {
  /** Only rows with this status; null for all of them. */
  status: Status | null;
  page: number;
}

export interface Listing<Row> extends Page<Row> {
  source: DataSource;
}

const SUBMISSION_ORDER: readonly SubmissionStatus[] = [
  "new",
  "reviewing",
  "offer_sent",
  "accepted",
  "declined",
  "completed",
];
const MESSAGE_ORDER: readonly MessageStatus[] = ["new", "read", "archived"];

/**
 * Sell requests for one page of the list: the ones that still need a first
 * look on top (status "new"), then the rest in the order of the steps, and
 * the newest first within each step.
 */
export async function listSellRequests(
  admin: AdminSession,
  { status, page }: ListOptions<SubmissionStatus>,
): Promise<Listing<AdminSellRequestSummary>> {
  mustBeAdmin(admin);
  const source = dataSource();
  if (source === "sample") {
    const rows = sampleSellRequests(today())
      .filter((request) => !status || request.status === status)
      .sort(
        (a, b) =>
          SUBMISSION_ORDER.indexOf(a.status) - SUBMISSION_ORDER.indexOf(b.status) ||
          b.createdAt.localeCompare(a.createdAt),
      );
    return { source, ...paginate<AdminSellRequestSummary>(rows, page) };
  }

  const supabase = getAdminSupabase();
  if (!supabase) return { source: "none", rows: [], total: 0, page: 1, pageCount: 1 };

  const from = (page - 1) * PAGE_SIZE;
  let query = supabase.from("sell_submissions").select(SELL_LIST_COLUMNS, { count: "exact" });
  if (status) query = query.eq("status", status);
  const { data, error, count } = await query
    // The status column is an enum, which sorts in the order its values were declared: "new" first.
    .order("status", { ascending: true })
    .order("created_at", { ascending: false })
    // A unique last key, so rows with the same time never appear on two pages or on none.
    .order("id", { ascending: true })
    .range(from, from + PAGE_SIZE - 1);

  if (error) {
    // Someone asked for a page past the end (an old link after rows were deleted): show the first page instead.
    if (error.code === RANGE_NOT_SATISFIABLE && page > 1) return listSellRequests(admin, { status, page: 1 });
    fail("the sell requests", error);
  }

  const total = count ?? 0;
  return { source, rows: (data as SellListRow[]).map(toSellSummary), total, page, pageCount: pageCountFor(total) };
}

export async function getSellRequest(admin: AdminSession, id: string): Promise<AdminSellRequest | null> {
  mustBeAdmin(admin);
  if (dataSource() === "sample") return sampleSellRequests(today()).find((request) => request.id === id) ?? null;

  const supabase = getAdminSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase.from("sell_submissions").select(SELL_COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("that sell request", error);
  return data ? toSellRequest(data as SellRow) : null;
}

/* ----------------------------------- messages --------------------------------- */

const MESSAGE_COLUMNS = "id, name, email, topic, message, status, created_at";

interface MessageRow {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: string;
  created_at: string;
}

function messageStatus(value: string): MessageStatus {
  return isMessageStatus(value) ? value : "new";
}

function toMessage(row: MessageRow): AdminMessage {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    topic: row.topic,
    message: row.message,
    status: messageStatus(row.status),
    createdAt: row.created_at,
  };
}

function toMessageSummary(message: AdminMessage): AdminMessageSummary {
  return {
    id: message.id,
    name: message.name,
    topic: message.topic,
    status: message.status,
    createdAt: message.createdAt,
    preview: previewOf(message.message),
  };
}

/** Messages for one page of the list: unread ones on top, then read, then archived; newest first within each. */
export async function listMessages(
  admin: AdminSession,
  { status, page }: ListOptions<MessageStatus>,
): Promise<Listing<AdminMessageSummary>> {
  mustBeAdmin(admin);
  const source = dataSource();
  if (source === "sample") {
    const rows = sampleMessages(today())
      .filter((message) => !status || message.status === status)
      .sort(
        (a, b) =>
          MESSAGE_ORDER.indexOf(a.status) - MESSAGE_ORDER.indexOf(b.status) || b.createdAt.localeCompare(a.createdAt),
      )
      .map(toMessageSummary);
    return { source, ...paginate(rows, page) };
  }

  const supabase = getAdminSupabase();
  if (!supabase) return { source: "none", rows: [], total: 0, page: 1, pageCount: 1 };

  const from = (page - 1) * PAGE_SIZE;
  let query = supabase.from("contact_messages").select(MESSAGE_COLUMNS, { count: "exact" });
  if (status) query = query.eq("status", status);
  const { data, error, count } = await query
    .order("status", { ascending: true })
    .order("created_at", { ascending: false })
    // A unique last key, so rows with the same time never appear on two pages or on none.
    .order("id", { ascending: true })
    .range(from, from + PAGE_SIZE - 1);

  if (error) {
    if (error.code === RANGE_NOT_SATISFIABLE && page > 1) return listMessages(admin, { status, page: 1 });
    fail("the messages", error);
  }

  const total = count ?? 0;
  const rows = (data as MessageRow[]).map((row) => toMessageSummary(toMessage(row)));
  return { source, rows, total, page, pageCount: pageCountFor(total) };
}

export async function getMessage(admin: AdminSession, id: string): Promise<AdminMessage | null> {
  mustBeAdmin(admin);
  if (dataSource() === "sample") return sampleMessages(today()).find((message) => message.id === id) ?? null;

  const supabase = getAdminSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase.from("contact_messages").select(MESSAGE_COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("that message", error);
  return data ? toMessage(data as MessageRow) : null;
}

/* ----------------------------------- overview --------------------------------- */

const OVERVIEW_ROWS = 5;
const NEXT_DATES = 3;
const RECENT_DAYS = 30;

export interface Overview {
  source: DataSource;
  today: string;
  newSellRequests: number;
  unreadMessages: number;
  /** Published dates that have not finished yet. */
  upcomingDates: number;
  /** Sell requests received in the last 30 days, today included. */
  recentSellRequests: number;
  nextEvents: AdminVendingEvent[];
  latestSellRequests: AdminSellRequestSummary[];
  latestMessages: AdminMessageSummary[];
  /** Sell requests per seven days for the chart, oldest first. */
  weeks: WeekPoint[];
}

export async function getOverview(admin: AdminSession): Promise<Overview> {
  mustBeAdmin(admin);
  const day = today();
  const timeZone = siteConfig.timeZone;
  const windows = weekWindows(day, CHART_WEEKS);
  const recentFrom = startOfDayIn(addDays(day, -(RECENT_DAYS - 1)), timeZone);
  // Started now and awaited later, so the schedule is read at the same time as the counts below, not before them.
  const schedulePromise = listEvents(admin);
  const shared = (schedule: AdminSchedule) => ({
    today: day,
    upcomingDates: schedule.upcoming.length,
    nextEvents: schedule.upcoming.slice(0, NEXT_DATES),
  });

  if (dataSource() === "sample") {
    const requests = sampleSellRequests(day);
    const messages = sampleMessages(day);
    return {
      source: "sample",
      ...shared(await schedulePromise),
      newSellRequests: requests.filter((request) => request.status === "new").length,
      unreadMessages: messages.filter((message) => message.status === "new").length,
      recentSellRequests: requests.filter((request) => new Date(request.createdAt) >= recentFrom).length,
      latestSellRequests: requests.slice(0, OVERVIEW_ROWS),
      latestMessages: messages.slice(0, OVERVIEW_ROWS).map(toMessageSummary),
      weeks: countByWeek(
        requests.map((request) => request.createdAt),
        windows,
        timeZone,
      ),
    };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return {
      source: "none",
      ...shared(await schedulePromise),
      newSellRequests: 0,
      unreadMessages: 0,
      recentSellRequests: 0,
      latestSellRequests: [],
      latestMessages: [],
      weeks: windows.map((window) => ({ ...window, count: 0 })),
    };
  }

  /** Counts rows without fetching them, so the answer is exact however many there are. */
  const countSell = async (what: string, since: Date | null, before: Date | null, status?: SubmissionStatus) => {
    let query = supabase.from("sell_submissions").select("id", { count: "exact", head: true });
    if (status) query = query.eq("status", status);
    if (since) query = query.gte("created_at", since.toISOString());
    if (before) query = query.lt("created_at", before.toISOString());
    const { count, error } = await query;
    if (error) fail(what, error);
    return count ?? 0;
  };

  const [schedule, newSellRequests, recentSellRequests, unread, latestSell, latestMessages, weekCounts] =
    await Promise.all([
      schedulePromise,
      countSell("the number of new sell requests", null, null, "new"),
      countSell("the number of recent sell requests", recentFrom, null),
      supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new"),
      supabase
        .from("sell_submissions")
        .select(SELL_LIST_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(OVERVIEW_ROWS),
      supabase
        .from("contact_messages")
        .select(MESSAGE_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(OVERVIEW_ROWS),
      Promise.all(
        windows.map((window) => {
          const { start, end } = windowBounds(window, timeZone);
          return countSell("the weekly sell request numbers", start, end);
        }),
      ),
    ]);

  if (unread.error) fail("the number of unread messages", unread.error);
  if (latestSell.error) fail("the newest sell requests", latestSell.error);
  if (latestMessages.error) fail("the newest messages", latestMessages.error);

  return {
    source: "database",
    ...shared(schedule),
    newSellRequests,
    unreadMessages: unread.count ?? 0,
    recentSellRequests,
    latestSellRequests: (latestSell.data as SellListRow[]).map(toSellSummary),
    latestMessages: (latestMessages.data as MessageRow[]).map((row) => toMessageSummary(toMessage(row))),
    weeks: windows.map((window, index) => ({ ...window, count: weekCounts[index] ?? 0 })),
  };
}
