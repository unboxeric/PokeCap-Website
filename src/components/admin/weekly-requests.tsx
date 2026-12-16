import { formatDateSpan, formatShortDate } from "@/lib/admin/format";
import { formatAverage, sideOfAverage, summariseWeeks, type WeekPoint } from "@/lib/admin/weekly";
import { cn, plural } from "@/lib/utils";
import styles from "./data-table.module.css";
import { EmptyState } from "./empty-state";
import { SideKey, WeeklyChart, type ChartPoint } from "./weekly-chart";

const SIDE_LABELS = { above: "Above", below: "Below", level: "Level" } as const;

/**
 * "Sell requests received per week" on the overview: one sentence that says
 * what the chart shows, the chart, a legend, and the same numbers as a table
 * for anyone who would rather read them (or cannot see the chart).
 *
 * Each point is seven days, the newest ending today, so every point covers
 * the same number of days.
 */
export function WeeklyRequests({ weeks, headingId }: { weeks: readonly WeekPoint[]; headingId: string }) {
  const summary = summariseWeeks(weeks);
  const averageText = formatAverage(summary.average);
  const points: ChartPoint[] = weeks.map((week) => ({
    label: formatDateSpan(week.from, week.to),
    tick: formatShortDate(week.to),
    count: week.count,
    side: sideOfAverage(week.count, summary.average),
  }));
  const latestSide = sideOfAverage(summary.latest, summary.average);

  return (
    <section
      aria-labelledby={headingId}
      className="glass glass-panel rounded-[1.125rem] border-2 border-pine/25 p-4 text-ink sm:p-5"
    >
      <h2 id={headingId} className="font-display text-[1.12rem] leading-tight font-semibold">
        Sell requests received per week
      </h2>

      {summary.total === 0 ? (
        <div className="mt-4">
          <EmptyState title="No sell requests in the last 12 weeks">
            <p>When people send the sell form, the weekly numbers appear here.</p>
          </EmptyState>
        </div>
      ) : (
        <>
          <p className="mt-1 max-w-[68ch] text-[0.97rem] text-ink-soft">
            {plural(summary.total, "request")} in the last {weeks.length} weeks, an average of {averageText} a week.{" "}
            {plural(summary.latest, "request")} in the last seven days, which is{" "}
            {latestSide === "level" ? "level with" : latestSide} the average.
          </p>

          <WeeklyChart
            points={points}
            average={summary.average}
            averageText={averageText}
            noun="request"
            className="mt-4"
          />

          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.9rem]">
            <li className="flex items-center gap-2">
              <SideKey side="above" />
              Above the average (solid points)
            </li>
            <li className="flex items-center gap-2">
              <SideKey side="below" />
              Below the average (hollow points)
            </li>
            <li className="flex items-center gap-2">
              <SideKey side="average" />
              Average of the {weeks.length} weeks: {averageText}
            </li>
          </ul>

          <details className="mt-3">
            <summary className="link inline-flex min-h-11 cursor-pointer items-center text-[0.95rem]">
              Show these numbers as a table
            </summary>
            <div
              role="region"
              aria-label="Sell requests per week (table, scrolls sideways on a small screen)"
              tabIndex={0}
              className={cn("relative mt-2 overflow-x-auto rounded-xl border-2 border-pine/20", styles.frame)}
            >
              <table className="w-full min-w-[26rem] border-collapse text-left text-[0.95rem]">
                <caption className="visually-hidden">
                  Sell requests received in each of the last {weeks.length} weeks, oldest first. Each week is seven
                  days.
                </caption>
                <thead>
                  <tr className="bg-bluebell/10">
                    <th scope="col" className="px-3.5 py-2 text-[0.88rem] font-bold">
                      Seven days
                    </th>
                    <th scope="col" className="px-3.5 py-2 text-right text-[0.88rem] font-bold">
                      Requests
                    </th>
                    <th scope="col" className="px-3.5 py-2 text-[0.88rem] font-bold">
                      Against the average of {averageText}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((point) => (
                    <tr key={point.label} className="border-t border-pine/15">
                      <th scope="row" className="px-3.5 py-1.5 font-semibold whitespace-nowrap">
                        {point.label}
                      </th>
                      <td className="tabular px-3.5 py-1.5 text-right">{point.count}</td>
                      <td className="px-3.5 py-1.5">{SIDE_LABELS[point.side]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
