import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * A small comparison table for a guide.
 *
 *   <GuideTable table={{ caption: "...", columns: ["Way to sell", "Time it takes"], rows: [["A card buyer", "Least"]] }} />
 *
 * The first cell of each row is that row's heading. Keep it to three or four
 * columns of short text. On a narrow phone the table scrolls sideways inside
 * its own frame (the page itself never does), and the frame can be focused so
 * a keyboard user can scroll it too.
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
  const captionId = useId();
  return (
    <div
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
      className={cn("sticker sticker-flat overflow-x-auto", className)}
    >
      <table className="w-full min-w-[28rem] border-collapse text-left text-[0.95rem]">
        <caption id={captionId} className="px-4 pt-4 pb-2 text-left font-bold">
          {table.caption}
        </caption>
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column} scope="col" className="border-b-2 border-pine/25 bg-foam px-4 py-2.5 align-bottom">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row[0]} className="border-b border-pine/15 last:border-b-0">
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row" className="px-4 py-2.5 align-top font-bold">
                    {cell}
                  </th>
                ) : (
                  <td key={index} className="px-4 py-2.5 align-top text-ink-soft">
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
