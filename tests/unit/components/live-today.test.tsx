import { render, renderHook, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroBadge } from "@/components/home/hero-badge";
import { EventCard } from "@/components/schedule/event-card";
import { NextShowCountdown } from "@/components/schedule/next-show-countdown";
import { useLiveToday } from "@/components/schedule/use-live-today";
import type { VendingEvent } from "@/lib/schedule/types";

/*
 * The home page, /schedule and /buy are built from the cached schedule, so
 * the first visitor after a quiet night can get a copy built the day before.
 * Every date label then moves forward to the visitor's own date together
 * (useLiveToday), and never back, so the labels on one page always agree.
 *
 * These tests set the visitor's clock. 22 March 2031 is a Saturday.
 */

/** Sets the visitor's clock to the middle of a YYYY-MM-DD day in Ottawa (17:00 UTC is noon or 1pm there). */
function setVisitorDay(day: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${day}T17:00:00Z`));
}

afterEach(() => {
  vi.useRealTimers();
});

const show: VendingEvent = {
  id: "e-1",
  title: "Ottawa Card Show",
  venue: "Nepean Sportsplex",
  city: "Ottawa",
  startsOn: "2031-03-22",
  endsOn: null,
  hours: "10am to 4pm",
  details: "Table 12, near the entrance.",
  link: "https://example.com/ottawa-card-show",
};

/** A one-day show ten days earlier, already over by the time `show` comes round. */
const earlier: VendingEvent = { ...show, id: "e-0", title: "Spring swap meet", startsOn: "2031-03-12" };

/** The words a screen reader hears: the count-up's moving copy of the number is hidden from it. */
function spokenText(element: HTMLElement): string {
  const copy = element.cloneNode(true) as HTMLElement;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

describe("useLiveToday", () => {
  it("moves the page's date forward to the visitor's date", () => {
    setVisitorDay("2031-03-21");
    expect(renderHook(() => useLiveToday("2031-03-20")).result.current).toBe("2031-03-21");
  });

  it("never moves it back when the visitor's clock is behind", () => {
    setVisitorDay("2031-03-01");
    expect(renderHook(() => useLiveToday("2031-03-20")).result.current).toBe("2031-03-20");
  });
});

describe("the next show countdown and the card labels", () => {
  it("agree when the cached page was built the day before: both say tomorrow", () => {
    setVisitorDay("2031-03-21");
    render(
      <>
        <NextShowCountdown events={[show]} today="2031-03-20" />
        <EventCard event={show} today="2031-03-20" />
      </>,
    );

    expect(screen.getByText("Our next show is tomorrow")).toBeInTheDocument();
    expect(within(screen.getByRole("article")).getByText("Tomorrow")).toBeInTheDocument();
  });

  it("agree on the day of the show: both say today", () => {
    setVisitorDay("2031-03-22");
    render(
      <>
        <NextShowCountdown events={[show]} today="2031-03-21" />
        <EventCard event={show} today="2031-03-21" />
      </>,
    );

    expect(screen.getByText("Our next show is on today")).toBeInTheDocument();
    expect(within(screen.getByRole("article")).getByText("Today")).toBeInTheDocument();
  });

  it("counts to the next show when the first one has finished by the visitor's date", () => {
    setVisitorDay("2031-03-13");
    render(<NextShowCountdown events={[earlier, show]} today="2031-03-12" />);

    expect(spokenText(screen.getByText(/Next show in/))).toBe("Next show in 9 days");
  });

  it("disappears when every show has finished by the visitor's date", () => {
    setVisitorDay("2031-03-23");
    const { container } = render(<NextShowCountdown events={[show]} today="2031-03-21" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("counts from the page's own date when the visitor's clock is behind", () => {
    setVisitorDay("2031-03-01");
    render(<NextShowCountdown events={[show]} today="2031-03-21" />);
    expect(screen.getByText("Our next show is tomorrow")).toBeInTheDocument();
  });

  it("is already in the page as built, from the page's own date, before any JavaScript runs", () => {
    setVisitorDay("2031-03-22");
    const html = renderToString(<NextShowCountdown events={[show]} today="2031-03-21" />);
    expect(html).toContain("Our next show is tomorrow");
  });

  it("hands the browser only the dates of each show, not the rest of the event", () => {
    const sticker = NextShowCountdown({ events: [earlier, show], today: "2031-03-10" });
    expect(sticker?.props.dates).toEqual([
      { startsOn: "2031-03-12", endsOn: null },
      { startsOn: "2031-03-22", endsOn: null },
    ]);
  });

  it("draws nothing when no show is announced", () => {
    const { container } = render(<NextShowCountdown events={[]} today="2031-03-10" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("the home page badge", () => {
  it("says a show is on now on its first day, although the cached page was built the day before", () => {
    setVisitorDay("2031-03-22");
    render(<HeroBadge events={[show]} today="2031-03-21" />);

    const badge = screen.getByRole("link");
    expect(badge).toHaveAttribute("href", "/schedule");
    expect(badge).toHaveTextContent("At a show now");
    expect(badge).toHaveTextContent("Ottawa");
  });

  it("still says next show when the visitor's clock is behind the page", () => {
    setVisitorDay("2031-03-01");
    render(<HeroBadge events={[show]} today="2031-03-21" />);

    const badge = screen.getByRole("link");
    expect(badge).toHaveTextContent("Next show");
    expect(badge).not.toHaveTextContent("At a show now");
  });

  it("moves on to the next show once the first has finished by the visitor's date", () => {
    setVisitorDay("2031-03-13");
    render(<HeroBadge events={[earlier, show]} today="2031-03-12" />);

    const badge = screen.getByRole("link");
    expect(badge).toHaveTextContent("Next show");
    expect(badge.querySelector("time")).toHaveAttribute("datetime", "2031-03-22");
  });

  it("says what PokeCap buys once every show has finished by the visitor's date", () => {
    setVisitorDay("2031-03-23");
    render(<HeroBadge events={[show]} today="2031-03-21" />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("We buy singles, sealed and graded")).toBeInTheDocument();
  });
});
