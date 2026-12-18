import { glassClass } from "@/components/ui/glass";
import { cn } from "@/lib/utils";

/**
 * A small comparison table for a guide.
 *
 *   <GuideTable table={{ caption: "...", columns: ["Way to sell", "Time it takes"], rows: [["A card buyer", "Least"]] }} />
 *
 * The first cell of each row is that row's heading. Keep it to three or four
 * columns of short text.
 *
 * On a phone there is no room for columns, so each row is stacked instead:
 * the row's heading, then one "Column: value" line per cell. It is still one
 * real <table>. The roles written out below look redundant, but they are what
 * keeps it announced as a table by screen readers once the phone layout has
 * changed how the rows are displayed.
 */
export interface GuideTableData {
  /** Says what the table compares. Shown above it and read out by screen readers. */
  caption: string;
  /** Column headings, the first one for the row-heading column. */
  columns: readonly string[];
  /** One array per row, with as many cells as there are columns. */
  rows: readonly (readonly string[])[];
}

export function GuideTable({ table, className }: { table: GuideTableData; className?: string }) {
  return (
    <div className={cn("overflow-hidden", glassClass("panel"), className)}>
      <table role="table" className="block w-full border-collapse text-left sm:table sm:text-[0.95rem]">
        <caption className="block px-4 pt-4 pb-2 text-left font-bold sm:table-caption">{table.caption}</caption>
        {/* On a phone the column headings are repeated inside each row, so this row is kept for screen readers only. */}
        <thead role="rowgroup" className="max-sm:sr-only">
          <tr role="row">
            {table.columns.map((column) => (
              <th
                key={column}
                role="columnheader"
                scope="col"
                className="border-b-2 border-pine/25 bg-white/55 px-4 py-2.5 align-bottom"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block sm:table-row-group">
          {table.rows.map((row) => (
            <tr key={row[0]} role="row" className="block border-t border-pine/15 px-4 py-3 sm:table-row sm:p-0">
              {row.map((cell, index) =>
                index === 0 ? (
                  <th
                    key={index}
                    role="rowheader"
                    scope="row"
                    className="block pb-1 font-display text-[1.05rem] font-semibold sm:table-cell sm:px-4 sm:py-2.5 sm:align-top sm:font-sans sm:text-[length:inherit] sm:font-bold"
                  >
                    {cell}
                  </th>
                ) : (
                  <td
                    key={index}
                    role="cell"
                    className="block py-0.5 text-ink-soft sm:table-cell sm:px-4 sm:py-2.5 sm:align-top"
                  >
                    {/* Shown on a phone only. Screen readers get the column heading from the table itself. */}
                    <span aria-hidden="true" className="font-bold text-ink sm:hidden">
                      {table.columns[index]}:{" "}
                    </span>
                    {cell}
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
