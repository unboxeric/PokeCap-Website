import "server-only";
import { siteConfig } from "@/config/site";
import type { AdminSession } from "@/lib/auth/session";
import { todayIn } from "@/lib/schedule/dates";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { AdminReadError, dataSource } from "./queries";
import { isPastRetention, retentionCutoff, retentionPeriodFrom, type RetentionPeriod } from "./retention";
import { sampleMessages, sampleSellRequests } from "./sample";
import type { DataSource } from "./types";

/**
 * The stored-data log for /admin/data: per table, how many submissions are
 * kept, the oldest one, and how many are past the retention period.
 *
 * Only counts and dates leave this file, never a name, an address or what
 * anybody wrote. Like ./queries.ts it takes the AdminSession from adminPage(),
 * is never cached, and must be called inside <Suspense>.
 */

/** The two tables visitors write to (buy_requests is archived and unused). */
export type SubmissionTable = "sell_submissions" | "contact_messages";

export interface TableInfo {
  table: SubmissionTable;
  /** What the owner calls them. */
  label: string;
  /** The admin list of them. */
  href: string;
  /**
   * The date columns whose LATER value is the "last contact". A row is past
   * the retention period only when every one of them is before the cutoff.
   * contact_messages has no updated_at column, so only its sending date counts.
   */
  lastContactColumns: readonly ("created_at" | "updated_at")[];
}

export const SUBMISSION_TABLES: readonly TableInfo[] = [
  {
    table: "sell_submissions",
    label: "Sell requests",
    href: "/admin/sell-requests",
    lastContactColumns: ["created_at", "updated_at"],
  },
  {
    table: "contact_messages",
    label: "Contact messages",
    href: "/admin/messages",
    lastContactColumns: ["created_at"],
  },
];

export interface StoredTable {
  table: SubmissionTable;
  label: string;
  href: string;
  total: number;
  /** ISO timestamp of the oldest one, or null when there are none. */
  oldest: string | null;
  /** How many are past the retention period, or null when no period is set. */
  pastRetention: number | null;
}

export interface DataLog {
  source: DataSource;
  /** Read from siteConfig.legal.submissionRetention; null when it names no period. */
  period: RetentionPeriod | null;
  /** ISO timestamp: a submission last in contact before this is past the period. */
  cutoff: string | null;
  tables: StoredTable[];
}

function mustBeAdmin(admin: AdminSession): void {
  if (!admin || admin.isAdmin !== true || !admin.userId) throw new AdminReadError("this page (no admin session)");
}

function fail(what: string, error: { code?: string; message?: string }): never {
  // Only the error code and its short message: the "details" of a database error can quote a row.
  console.error(`[admin] could not load ${what}`, { code: error.code, message: error.message });
  throw new AdminReadError(what);
}

function oldestOf(dates: string[]): string | null {
  let oldest: string | null = null;
  for (const date of dates) if (oldest === null || date < oldest) oldest = date;
  return oldest;
}

export async function getDataLog(admin: AdminSession, now: Date = new Date()): Promise<DataLog> {
  mustBeAdmin(admin);
  const period = retentionPeriodFrom(siteConfig.legal.submissionRetention);
  const cutoff = period ? retentionCutoff(now, period.months) : null;
  const source = dataSource();
  const base = { source, period, cutoff: cutoff?.toISOString() ?? null };

  if (source === "sample") {
    const day = todayIn(siteConfig.timeZone);
    const rows: Record<SubmissionTable, { createdAt: string; updatedAt?: string }[]> = {
      sell_submissions: sampleSellRequests(day),
      contact_messages: sampleMessages(day),
    };
    return {
      ...base,
      tables: SUBMISSION_TABLES.map(({ table, label, href }) => ({
        table,
        label,
        href,
        total: rows[table].length,
        oldest: oldestOf(rows[table].map((row) => row.createdAt)),
        pastRetention: cutoff ? rows[table].filter((row) => isPastRetention(row, cutoff)).length : null,
      })),
    };
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return {
      ...base,
      tables: SUBMISSION_TABLES.map(({ table, label, href }) => ({
        table,
        label,
        href,
        total: 0,
        oldest: null,
        pastRetention: cutoff ? 0 : null,
      })),
    };
  }

  const cutoffIso = cutoff?.toISOString() ?? null;

  /** Counts without fetching rows, and reads only the single oldest date. */
  async function describe({ table, label, href, lastContactColumns }: TableInfo): Promise<StoredTable> {
    const countPast = async (): Promise<number | null> => {
      if (!cutoffIso) return null;
      let query = supabase!.from(table).select("id", { count: "exact", head: true });
      for (const column of lastContactColumns) query = query.lt(column, cutoffIso);
      const { count, error } = await query;
      if (error) fail(`how many ${label.toLowerCase()} are past the retention period`, error);
      return count ?? 0;
    };

    const [total, oldest, pastRetention] = await Promise.all([
      supabase!
        .from(table)
        .select("id", { count: "exact", head: true })
        .then(({ count, error }) => {
          if (error) fail(`how many ${label.toLowerCase()} are stored`, error);
          return count ?? 0;
        }),
      supabase!
        .from(table)
        .select("created_at")
        .order("created_at", { ascending: true })
        .limit(1)
        .then(({ data, error }) => {
          if (error) fail(`the oldest of the ${label.toLowerCase()}`, error);
          const first = (data as { created_at?: unknown }[] | null)?.[0]?.created_at;
          return typeof first === "string" ? first : null;
        }),
      countPast(),
    ]);
    return { table, label, href, total, oldest, pastRetention };
  }

  return { ...base, tables: await Promise.all(SUBMISSION_TABLES.map(describe)) };
}
