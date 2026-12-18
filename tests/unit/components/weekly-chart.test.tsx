import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WeeklyChart, type ChartPoint } from "@/components/admin/weekly-chart";
import { WeeklyRequests } from "@/components/admin/weekly-requests";
import { formatDateSpan } from "@/lib/admin/format";
import { weekWindows, type WeekPoint } from "@/lib/admin/weekly";
import { stubResizeObserver } from "./helpers";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Four weeks ending on 15 December 2026, oldest first, with the given counts. */
function weeksWith(counts: readonly number[]): WeekPoint[] {
  return weekWindows("2026-12-15", counts.length).map((window, index) => ({ ...window, count: counts[index] }));
}

const weeks = weeksWith([0, 2, 2, 4]); // 8 in all, an average of 2
const labels = weeks.map((week) => formatDateSpan(week.from, week.to));

const SLIDER = /Step through the weeks of the chart/;

describe("sell requests per week (the section on the overview)", () => {
  it("is a named section whose first sentence says what the chart shows", () => {
    render(<WeeklyRequests weeks={weeks} headingId="weekly" />);

    const section = screen.getByRole("region", { name: "Sell requests received per week" });
    expect(within(section).getByRole("heading", { level: 2, name: "Sell requests received per week" })).toBeInTheDocument();
    expect(section).toHaveTextContent(
      "8 requests in the last 4 weeks, an average of 2 a week. 4 requests in the last seven days, which is above the average.",
    );
  });

  it.each([
    [[4, 2, 2, 0], "0 requests in the last seven days, which is below the average."],
    [[1, 3, 2, 2], "2 requests in the last seven days, which is level with the average."],
    [[0, 0, 0, 1], "1 request in the last 4 weeks, an average of 0.3 a week. 1 request in the last seven days, which is above the average."],
  ])("puts the newest week against the average in words (%j)", (counts, sentence) => {
    render(<WeeklyRequests weeks={weeksWith(counts)} headingId="weekly" />);
    expect(screen.getByRole("region", { name: "Sell requests received per week" })).toHaveTextContent(sentence);
  });

  it("has a legend that explains the marks without relying on colour", () => {
    render(<WeeklyRequests weeks={weeks} headingId="weekly" />);

    expect(screen.getByText("Above the average (solid points)")).toBeInTheDocument();
    expect(screen.getByText("Below the average (hollow points)")).toBeInTheDocument();
    expect(screen.getByText("Average of the 4 weeks: 2")).toBeInTheDocument();
  });

  it("offers the same numbers as a real table, one row per week, with the side of the average in words", () => {
    render(<WeeklyRequests weeks={weeks} headingId="weekly" />);

    expect(screen.getByText("Show these numbers as a table").tagName).toBe("SUMMARY");
    const table = screen.getByRole("table", { name: /Sell requests received in each of the last 4 weeks, oldest first/ });
    const headings = within(table).getAllByRole("columnheader");
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Seven days",
      "Requests",
      "Against the average of 2",
    ]);
    for (const heading of headings) expect(heading).toHaveAttribute("scope", "col");

    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(4);
    const read = rows.map((row) => [
      within(row).getByRole("rowheader").textContent,
      ...within(row).getAllByRole("cell").map((cell) => cell.textContent),
    ]);
    expect(read).toEqual([
      [labels[0], "0", "Below"],
      [labels[1], "2", "Level"],
      [labels[2], "2", "Level"],
      [labels[3], "4", "Above"],
    ]);
    for (const row of rows) expect(within(row).getByRole("rowheader")).toHaveAttribute("scope", "row");

    // The table scrolls inside its own frame, which the keyboard can reach.
    expect(screen.getByRole("region", { name: /Sell requests per week \(table/ })).toHaveAttribute("tabindex", "0");
  });

  it("says there is nothing yet, instead of drawing a flat line, when no requests came in", () => {
    render(<WeeklyRequests weeks={weeksWith(Array.from({ length: 12 }, () => 0))} headingId="weekly" />);

    expect(screen.getByRole("heading", { level: 2, name: "Sell requests received per week" })).toBeInTheDocument();
    expect(screen.getByText("No sell requests in the last 12 weeks")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

const points: ChartPoint[] = [
  { label: "Nov 18 to 24", tick: "Nov 24", count: 0, side: "below" },
  { label: "Nov 25 to Dec 1", tick: "Dec 1", count: 2, side: "level" },
  { label: "Dec 2 to 8", tick: "Dec 8", count: 1, side: "below" },
  { label: "Dec 9 to 15", tick: "Dec 15", count: 4, side: "above" },
];

function renderChart() {
  const view = render(<WeeklyChart points={points} average={1.75} averageText="1.8" noun="request" />);
  const slider = screen.getByRole("slider", { name: SLIDER });
  return { ...view, slider, frame: view.container.firstElementChild as HTMLElement };
}

describe("the weekly chart", () => {
  it("hides the drawing from screen readers and gives them a slider that reads out the newest week", () => {
    const { slider, container } = renderChart();

    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(slider).toHaveAttribute("aria-valuetext", "Dec 9 to 15: 4 requests, above the average");
    expect(slider).toHaveAttribute("min", "0");
    expect(slider).toHaveAttribute("max", "3");
    expect(slider).toHaveValue("3");
  });

  it("shows no readout until a week is pointed at or the slider has focus", () => {
    renderChart();
    expect(screen.queryByText("Above the average")).not.toBeInTheDocument();
    expect(screen.queryByText("4 requests")).not.toBeInTheDocument();
  });

  it("can be reached with Tab, which brings up the readout for the newest week", async () => {
    const user = userEvent.setup();
    renderChart();

    await user.tab();

    expect(screen.getByRole("slider", { name: SLIDER })).toHaveFocus();
    expect(screen.getByText("4 requests")).toBeInTheDocument();
    expect(screen.getByText("Dec 9 to 15")).toBeInTheDocument();
    // Which side of the average is said in words, not by colour.
    expect(screen.getByText("Above the average")).toBeInTheDocument();
  });

  it("stepping the slider moves the readout and what is read out, week by week", async () => {
    const user = userEvent.setup();
    const { slider } = renderChart();
    await user.tab();

    fireEvent.change(slider, { target: { value: "2" } });
    expect(slider).toHaveAttribute("aria-valuetext", "Dec 2 to 8: 1 request, below the average");
    expect(screen.getByText("1 request")).toBeInTheDocument();
    expect(screen.getByText("Below the average")).toBeInTheDocument();

    fireEvent.change(slider, { target: { value: "1" } });
    expect(slider).toHaveAttribute("aria-valuetext", "Nov 25 to Dec 1: 2 requests, level with the average");
    expect(screen.getByText("Level with the average")).toBeInTheDocument();

    fireEvent.change(slider, { target: { value: "0" } });
    expect(slider).toHaveAttribute("aria-valuetext", "Nov 18 to 24: 0 requests, below the average");
    expect(screen.getByText("0 requests")).toBeInTheDocument();
  });

  it("puts the readout away when the keyboard moves on", async () => {
    const user = userEvent.setup();
    renderChart();

    await user.tab();
    expect(screen.getByText("4 requests")).toBeInTheDocument();
    await user.tab();

    expect(screen.queryByText("4 requests")).not.toBeInTheDocument();
  });

  it("shows the week under the mouse and puts it away when the mouse leaves", () => {
    const { frame } = renderChart();

    // The plot starts 34px in; jsdom has no layout, so the chart is at its fallback width of 640px.
    fireEvent.pointerMove(frame, { clientX: 34, pointerType: "mouse" });
    expect(screen.getByText("Nov 18 to 24")).toBeInTheDocument();
    expect(screen.getByText("0 requests")).toBeInTheDocument();

    fireEvent.pointerMove(frame, { clientX: 5000, pointerType: "mouse" });
    expect(screen.getByText("Dec 9 to 15")).toBeInTheDocument();

    fireEvent.pointerMove(frame, { clientX: -50, pointerType: "mouse" });
    expect(screen.getByText("Nov 18 to 24")).toBeInTheDocument();

    fireEvent.pointerLeave(frame, { pointerType: "mouse" });
    expect(screen.queryByText("Nov 18 to 24")).not.toBeInTheDocument();
  });

  it("keeps the last week touched on a touch screen, where there is no hover", () => {
    const { frame } = renderChart();

    fireEvent.pointerDown(frame, { clientX: 34, pointerType: "touch" });
    fireEvent.pointerLeave(frame, { pointerType: "touch" });

    expect(screen.getByText("Nov 18 to 24")).toBeInTheDocument();
  });

  it("the slider takes over from the mouse", async () => {
    const user = userEvent.setup();
    const { frame, slider } = renderChart();

    await user.tab();
    fireEvent.pointerMove(frame, { clientX: 34, pointerType: "mouse" });
    expect(screen.getByText("Nov 18 to 24")).toBeInTheDocument();

    fireEvent.change(slider, { target: { value: "2" } });
    expect(screen.getByText("Dec 2 to 8")).toBeInTheDocument();
    expect(screen.queryByText("Nov 18 to 24")).not.toBeInTheDocument();
  });

  it("names the average line with its number", () => {
    const { container } = renderChart();
    expect(container.querySelector("svg")).toHaveTextContent("Average1.8");
  });

  it("draws at its real width once it has been measured, and still works with a single week", () => {
    const observers = stubResizeObserver();
    const { container } = render(
      <WeeklyChart points={[points[3]]} average={4} averageText="4" noun="request" />,
    );

    expect(observers).toHaveLength(1);
    expect(observers[0].observed).toHaveLength(1);
    expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 640 232");
    expect(screen.getByRole("slider", { name: SLIDER })).toHaveAttribute(
      "aria-valuetext",
      "Dec 9 to 15: 4 requests, above the average",
    );
    // No NaN in the drawing when there is only one point to place.
    expect(container.innerHTML).not.toContain("NaN");
  });
});
