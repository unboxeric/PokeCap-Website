/**
 * The two tables visitors write to, as the stored-data page and the
 * "delete old submissions" action see them. Pure data, no "server-only".
 * (buy_requests is archived and unused, so it is not listed.)
 */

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

