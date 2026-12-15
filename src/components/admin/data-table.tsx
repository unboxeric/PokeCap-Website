import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "./data-table.module.css";

export interface Column<Row> {
  /** A stable name for the column. */
  key: string;
  /** The column heading. */
  header: string;
  /** What goes in the cell for a row. Text from a visitor must be passed as plain text. */
  cell: (row: Row) => ReactNode;
  /**
   * Marks the column that names the row (its title or who it is from). Its
   * cells become row headings, which is what a screen reader reads out when
   * moving down a column.
   */
  rowHeader?: boolean;
  /**
   * Extra classes for the column's cells. Text wraps by default; give short
   * columns (dates, badges, buttons) `whitespace-nowrap` so they stay on one line.
   */
  className?: string;
  /** Hide the heading's words visually (they are still read out). For a column of buttons. */
  headerHidden?: boolean;
}

interface DataTableProps<Row> {
  /** Says what the table lists. Read out by screen readers; shown above the table unless `captionHidden`. */
  caption: string;
  captionHidden?: boolean;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  /** The narrowest the table may get before it scrolls sideways instead. A Tailwind min-width class. */
  minWidth?: string;
  className?: string;
}

/**
 * A real HTML table with a caption and proper heading cells.
 *
 * On a narrow screen the table keeps its columns and scrolls sideways inside
 * its own frame (the page itself never scrolls sideways). A soft shadow at the
 * edge shows there is more to see (data-table.module.css). The frame can be
 * focused, so keyboard users can scroll it with the arrow keys.
 */
export function DataTable<Row>({
  caption,
  captionHidden = false,
  columns,
  rows,
  rowKey,
  minWidth = "min-w-[38rem]",
  className,
}: DataTableProps<Row>) {
  return (
    <div
      role="region"
      aria-label={`${caption} (table, scrolls sideways on a small screen)`}
      tabIndex={0}
      // "relative" keeps visually hidden text inside the cells from stretching the page itself.
      className={cn("relative overflow-x-auto rounded-[1.125rem] border-2 border-pine/25", styles.frame, className)}
    >
      <table className={cn("w-full border-collapse text-left text-[0.97rem]", minWidth)}>
        <caption
          className={cn(
            captionHidden ? "visually-hidden" : "px-4 pt-3.5 pb-2 text-left font-display text-[1.05rem] font-semibold",
          )}
        >
          {caption}
        </caption>
        <thead>
          <tr className="bg-bluebell/10">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "border-y-2 border-pine/20 px-4 py-2.5 text-[0.88rem] font-bold whitespace-nowrap",
                  column.className,
                )}
              >
                {column.headerHidden ? <span className="visually-hidden">{column.header}</span> : column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-pine/15 last:border-b-0 hover:bg-bluebell/10">
              {columns.map((column) =>
                column.rowHeader ? (
                  <th
                    key={column.key}
                    scope="row"
                    className={cn("px-4 py-2.5 align-middle font-bold [overflow-wrap:anywhere]", column.className)}
                  >
                    {column.cell(row)}
                  </th>
                ) : (
                  <td key={column.key} className={cn("px-4 py-2.5 align-middle", column.className)}>
                    {column.cell(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
