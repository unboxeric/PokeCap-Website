import type { MessageStatus, SubmissionStatus } from "./statuses";

/**
 * What the admin pages work with. These are picked, renamed copies of the
 * database rows (never the raw rows), so a new column in the database does
 * not reach a page by accident.
 *
 * Everything a visitor typed (name, email, description, photo link, message)
 * is untrusted text: pages show it as plain text only.
 */

export interface AdminSellRequest {
  id: string;
  name: string;
  email: string;
  /** A stored key from COLLECTION_TYPES in src/lib/forms/options.ts. */
  collectionType: string;
  estimatedCount: number | null;
  description: string;
  /** Whatever was stored in photo_links. Check it with safeHttpsHref() before linking to it. */
  photoLink: string | null;
  /** A stored key from PAYOUT_LABELS in src/lib/forms/options.ts. */
  preferredPayout: string | null;
  status: SubmissionStatus;
  /** The owner's own record of what was offered, in cents. Never shown to the public. */
  offerCents: number | null;
  /** Private notes. Never shown to the public. */
  adminNotes: string | null;
  /** ISO timestamps. */
  createdAt: string;
  updatedAt: string;
}

/** The columns a list row needs. */
export type AdminSellRequestSummary = Pick<
  AdminSellRequest,
  "id" | "name" | "collectionType" | "estimatedCount" | "status" | "createdAt"
>;

export interface AdminMessage {
  id: string;
  name: string;
  email: string;
  /** A stored key from CONTACT_TOPICS in src/lib/forms/options.ts. */
  topic: string;
  message: string;
  status: MessageStatus;
  createdAt: string;
}

export type AdminMessageSummary = Pick<AdminMessage, "id" | "name" | "topic" | "status" | "createdAt"> & {
  /** The first line or so of the message, cut short on the server. */
  preview: string;
};

/**
 * Where the rows on a page came from:
 * "database" is the real thing, "sample" is the made-up preview data, and
 * "none" means no database is connected yet, so there is nothing to show.
 */
export type DataSource = "database" | "sample" | "none";

export interface Page<Row> {
  rows: Row[];
  /** How many rows match in total, across every page. */
  total: number;
  page: number;
  pageCount: number;
}
