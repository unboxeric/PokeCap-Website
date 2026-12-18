import type { Page } from "./types";

/**
 * Paging for the admin lists. Pure functions, no "server-only" import.
 * Page numbers arrive in the address ("?page=3"), where anybody can type
 * anything, so they are read defensively.
 */

export const PAGE_SIZE = 20;
const MAX_PAGE = 10_000;

type QueryValue = string | string[] | undefined;

export function firstValue(value: QueryValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** A whole page number of 1 or more; anything else is page 1. */
export function parsePage(value: QueryValue): number {
  const text = firstValue(value) ?? "";
  if (!/^\d{1,5}$/.test(text)) return 1;
  return Math.min(MAX_PAGE, Math.max(1, Number(text)));
}

export function pageCountFor(total: number, pageSize: number = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** One page cut out of a list that is already in memory (the sample data). */
export function paginate<Row>(rows: readonly Row[], page: number, pageSize: number = PAGE_SIZE): Page<Row> {
  const pageCount = pageCountFor(rows.length, pageSize);
  const current = Math.min(page, pageCount);
  const start = (current - 1) * pageSize;
  return { rows: rows.slice(start, start + pageSize), total: rows.length, page: current, pageCount };
}

/** An address for a list page: the path plus only the settings that differ from the default. */
export function listHref(path: string, query: { status?: string | null; page?: number }): string {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}
