import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SchedulePage from "@/app/schedule/page";
import { EventCard } from "@/components/schedule/event-card";
import { httpsUrl, socialLinks } from "@/components/schedule/links";
import { ScheduleEmpty } from "@/components/schedule/schedule-empty";
import { ScheduleList } from "@/components/schedule/schedule-list";
import { siteConfig } from "@/config/site";
import { formatEventDates } from "@/lib/schedule/dates";
import type { VendingEvent } from "@/lib/schedule/types";

// The page's one data call needs a server; the test plays its answer.
const { getSchedule } = vi.hoisted(() => ({ getSchedule: vi.fn() }));
vi.mock("@/lib/schedule/queries", () => ({ getSchedule }));

/*
 * Dates far in the future on purpose: the "Today" label may be moved FORWARD
 * to the date on the visitor's own clock, never back, so a `today` that is
 * later than the real date keeps these tests the same on any day they run.
 * 10 March 2031 is a Monday.
 */
const TODAY = "2031-03-10";

const show: VendingEvent = {
  id: "e-1",
  title: "Ottawa Card Show",
  venue: "Nepean Sportsplex",
  city: "Ottawa",
  startsOn: "2031-03-22",
  endsOn: null,
  hours: "10am to 4pm",
  details: "Table 12, near the entrance.\nFree parking.",
  link: "https://example.com/ottawa-card-show",
};

const when = (event: VendingEvent) => formatEventDates(event, siteConfig.formatLocale);

describe("EventCard, the full card", () => {
  it("is an article named by the event title, a level 3 heading unless told otherwise", () => {
    render(<EventCard event={show} today={TODAY} />);

    const card = screen.getByRole("article", { name: "Ottawa Card Show" });
    expect(within(card).getByRole("heading", { level: 3, name: "Ottawa Card Show" })).toBeInTheDocument();
    expect(within(card).getAllByRole("heading")).toHaveLength(1);
  });

  it.each([2, 3, 4] as const)("can make the title a level %i heading", (level) => {
    render(<EventCard event={show} today={TODAY} headingLevel={level} />);
    expect(screen.getByRole("heading", { level, name: "Ottawa Card Show" })).toBeInTheDocument();
  });

  it("writes the date out in words inside a <time> that carries the machine date", () => {
    render(<EventCard event={show} today={TODAY} />);

    const time = screen.getByText(when(show));
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2031-03-22");
    expect(time).toHaveTextContent("Saturday, March 22, 2031");
  });

  it("writes both days of a longer show, and the <time> carries the first day", () => {
    const weekend = { ...show, endsOn: "2031-03-23" };
    render(<EventCard event={weekend} today={TODAY} />);

    const time = screen.getByText(when(weekend));
    expect(time).toHaveTextContent("Saturday, March 22 to Sunday, March 23, 2031");
    expect(time).toHaveAttribute("datetime", "2031-03-22");
  });

  it("labels each fact for screen readers: when, where and the hours", () => {
    render(<EventCard event={show} today={TODAY} />);

    const terms = screen.getAllByRole("term").map((term) => term.textContent);
    expect(terms).toEqual(["When", "Where", "Hours"]);
    const answers = screen.getAllByRole("definition").map((answer) => answer.textContent);
    expect(answers).toEqual([when(show), "Nepean Sportsplex, Ottawa", "10am to 4pm"]);
  });

  it("shows the details with the owner's line breaks kept", () => {
    render(<EventCard event={show} today={TODAY} />);
    const details = screen.getByText(/Table 12, near the entrance\./);
    expect(details.textContent).toBe("Table 12, near the entrance.\nFree parking.");
  });

  it("links to the event's own page in a new tab, with no trust given to the address", () => {
    render(<EventCard event={show} today={TODAY} />);

    const link = screen.getByRole("link", { name: /^Event page\s*for Ottawa Card Show \(opens in a new tab\)$/ });
    expect(link).toHaveAttribute("href", "https://example.com/ottawa-card-show");
    expect(link).toHaveAttribute("target", "_blank");
    const rel = (link.getAttribute("rel") ?? "").split(/\s+/);
    expect(rel).toEqual(expect.arrayContaining(["noopener", "noreferrer", "nofollow"]));
  });

  it.each([
    ["an http address", "http://example.com/show"],
    ["a javascript: address", "javascript:alert(document.cookie)"],
    ["a data: address", "data:text/html,<script>alert(1)</script>"],
    ["an address with no scheme", "example.com/show"],
    ["a page on this site", "/admin"],
    ["something that is not an address", "see our Instagram"],
    ["nothing but spaces", "   "],
    ["no link at all", null],
  ])("shows no link for %s", (_name, link) => {
    render(<EventCard event={{ ...show, link }} today={TODAY} />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    // The card is otherwise complete.
    expect(screen.getByRole("heading", { name: "Ottawa Card Show" })).toBeInTheDocument();
  });

  it("shows everything the owner typed as plain text, even when it looks like HTML", () => {
    const hostile: VendingEvent = {
      ...show,
      title: `<img src=x onerror="alert(1)"> Show`,
      venue: "<b>Hall</b>",
      city: "<i>Ottawa</i>",
      hours: "<script>alert(2)</script>",
      details: `<a href="javascript:alert(3)">click</a>`,
    };
    const { container } = render(<EventCard event={hostile} today={TODAY} />);

    expect(screen.getByRole("heading", { name: `<img src=x onerror="alert(1)"> Show` })).toBeInTheDocument();
    expect(screen.getByText("<b>Hall</b>, <i>Ottawa</i>")).toBeInTheDocument();
    expect(screen.getByText("<script>alert(2)</script>")).toBeInTheDocument();
    expect(screen.getByText(`<a href="javascript:alert(3)">click</a>`)).toBeInTheDocument();
    expect(container.querySelector("img, script, b, i")).toBeNull();
    // The only link is the event's own (https) page.
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("leaves out the facts it does not have, without leaving empty labels behind", () => {
    render(<EventCard event={{ ...show, venue: null, city: null, hours: null, details: null, link: null }} today={TODAY} />);

    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["When"]);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows the place when only the town, or only the venue, is known", () => {
    const { rerender } = render(<EventCard event={{ ...show, venue: null }} today={TODAY} />);
    expect(screen.getAllByRole("definition")[1]).toHaveTextContent(/^Ottawa$/);

    rerender(<EventCard event={{ ...show, city: null }} today={TODAY} />);
    expect(screen.getAllByRole("definition")[1]).toHaveTextContent(/^Nepean Sportsplex$/);
  });

  it("hides the decorative date tile from screen readers, since the date is written out beside it", () => {
    render(<EventCard event={show} today={TODAY} />);
    const card = screen.getByRole("article");
    const hidden = card.querySelector('[aria-hidden="true"]');
    expect(hidden).toHaveTextContent("22");
    // The words of the date are outside it.
    expect(hidden).not.toContainElement(screen.getByText(when(show)));
  });

  it.each([
    ["2031-03-10", null, "Today"],
    ["2031-03-09", "2031-03-11", "Today"],
    ["2031-03-11", null, "Tomorrow"],
    ["2031-03-13", null, "This week"],
    ["2031-03-15", null, "This weekend"],
    ["2031-03-16", null, "This weekend"],
    ["2031-03-08", null, "Finished"],
  ])("an event on %s (to %s) is marked '%s' in words", (startsOn, endsOn, label) => {
    render(<EventCard event={{ ...show, startsOn, endsOn }} today={TODAY} />);
    expect(within(screen.getByRole("article")).getByText(label)).toBeInTheDocument();
  });

  it("an event further away carries no such mark", () => {
    render(<EventCard event={show} today={TODAY} />);
    for (const label of ["Today", "Tomorrow", "This week", "This weekend", "Finished"]) {
      expect(screen.queryByText(label)).not.toBeInTheDocument();
    }
  });

  it("can show the same event twice on a page without two elements sharing an id", () => {
    const { container } = render(
      <>
        <EventCard event={show} today={TODAY} />
        <EventCard event={show} today={TODAY} compact />
      </>,
    );
    const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getAllByRole("article", { name: "Ottawa Card Show" })).toHaveLength(2);
  });

  it("with the standard decoration behind it is still one article, and the decoration is hidden from screen readers", () => {
    const { container } = render(<EventCard event={show} today={TODAY} backdrop={1} className="max-w-xl" />);

    expect(screen.getAllByRole("article")).toHaveLength(1);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveClass("max-w-xl");
    const decoration = wrapper.firstElementChild as HTMLElement;
    expect(decoration).not.toBe(screen.getByRole("article"));
    expect(decoration.closest('[aria-hidden="true"]') ?? decoration.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe("EventCard, the compact card", () => {
  it("keeps the title, the date, the place and the hours", () => {
    render(<EventCard event={show} today={TODAY} compact headingLevel={4} />);

    const card = screen.getByRole("article", { name: "Ottawa Card Show" });
    expect(within(card).getByRole("heading", { level: 4, name: "Ottawa Card Show" })).toBeInTheDocument();
    expect(within(card).getByText(when(show))).toHaveAttribute("datetime", "2031-03-22");
    expect(within(card).getAllByRole("term").map((term) => term.textContent)).toEqual(["When", "Where", "Hours"]);
  });

  it("leaves out the details and the link to the event's page", () => {
    render(<EventCard event={show} today={TODAY} compact />);

    expect(screen.queryByText(/Table 12/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("still marks an event that is today", () => {
    render(<EventCard event={{ ...show, startsOn: TODAY }} today={TODAY} compact />);
    expect(screen.getByText("Today")).toBeInTheDocument();
  });
});

describe("ScheduleList", () => {
  const events: VendingEvent[] = [
    { ...show, id: "a", title: "March show", startsOn: "2031-03-22" },
    { ...show, id: "b", title: "March market", startsOn: "2031-03-29", endsOn: "2031-03-30" },
    { ...show, id: "c", title: "April show", startsOn: "2031-04-12" },
    { ...show, id: "d", title: "Next year's show", startsOn: "2032-03-20" },
  ];

  it("groups the events under one heading per month, in the order given", () => {
    render(<ScheduleList events={events} today={TODAY} />);

    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "March 2031",
      "April 2031",
      "March 2032",
    ]);
    const march = screen.getByRole("region", { name: "March 2031" });
    expect(within(march).getAllByRole("listitem")).toHaveLength(2);
    expect(within(march).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "March show",
      "March market",
    ]);
    expect(within(screen.getByRole("region", { name: "April 2031" })).getAllByRole("article")).toHaveLength(1);
    // The same month a year later is its own group.
    expect(within(screen.getByRole("region", { name: "March 2032" })).getByRole("article")).toHaveAccessibleName(
      "Next year's show",
    );
  });

  it("puts each month's events in a list, with event titles one level under the month", () => {
    render(<ScheduleList events={events} today={TODAY} />);

    const lists = screen.getAllByRole("list");
    expect(lists).toHaveLength(3);
    const levels = screen.getAllByRole("heading").map((heading) => heading.tagName);
    expect(levels).toEqual(["H2", "H3", "H3", "H2", "H3", "H2", "H3"]);
  });

  it("gives every month section an id of its own", () => {
    const { container } = render(<ScheduleList events={events} today={TODAY} />);
    const ids = [...container.querySelectorAll("h2")].map((heading) => heading.id);
    expect(ids).toEqual(["schedule-2031-03", "schedule-2031-04", "schedule-2032-03"]);
  });

  it("shows the full card for each event, link included", () => {
    render(<ScheduleList events={events.slice(0, 1)} today={TODAY} />);
    expect(screen.getByRole("link", { name: /Event page/ })).toHaveAttribute("rel", "noopener noreferrer nofollow");
    expect(screen.getByText(/Table 12/)).toBeInTheDocument();
  });
});

describe("ScheduleEmpty", () => {
  it("says plainly that no dates are announced, under a level 2 heading", () => {
    render(<ScheduleEmpty />);

    const section = screen.getByRole("region", { name: "No dates announced yet" });
    expect(within(section).getByRole("heading", { level: 2, name: "No dates announced yet" })).toBeInTheDocument();
    expect(section).toHaveTextContent("We have not announced our next show.");
  });

  it("points to what a visitor can still do: the sell form and the contact form", () => {
    render(<ScheduleEmpty />);

    expect(screen.getByRole("link", { name: "Sell us your cards" })).toHaveAttribute("href", "/sell");
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });

  it("lists exactly the social networks that have an address in the config, each opening safely in a new tab", () => {
    render(<ScheduleEmpty />);

    const expected = socialLinks(siteConfig.social);
    const external = screen.queryAllByRole("link", { name: /opens in a new tab/ });
    expect(external.map((link) => link.getAttribute("href"))).toEqual(expected.map((social) => social.href));
    for (const link of external) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    }
    if (expected.length === 0) expect(screen.queryByText("You can also find us on")).not.toBeInTheDocument();
  });
});

describe("the link checks behind the schedule", () => {
  it("lets through a well-formed https address only", () => {
    expect(httpsUrl(" https://example.com/show ")).toBe("https://example.com/show");
    for (const bad of ["http://example.com", "javascript:alert(1)", "JAVASCRIPT:alert(1)", "//example.com", "", null, undefined]) {
      expect(httpsUrl(bad)).toBeNull();
    }
  });

  it("offers a social network only when its address is a real https link", () => {
    const links = socialLinks({
      instagram: "https://www.instagram.com/pokecap",
      tiktok: "",
      youtube: "javascript:alert(1)",
      whatnot: "http://whatnot.com/user/pokecap",
      myspace: "https://myspace.com/pokecap",
    });
    expect(links).toEqual([{ key: "instagram", label: "Instagram", href: "https://www.instagram.com/pokecap" }]);
  });
});

describe("the schedule page", () => {
  it("lists the events it is given under the page's one main heading", async () => {
    getSchedule.mockResolvedValue({ today: TODAY, events: [show] });
    render(await SchedulePage());

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Card show schedule");
    expect(screen.getByRole("heading", { level: 2, name: "March 2031" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Ottawa Card Show" })).toBeInTheDocument();
    expect(screen.queryByText("No dates announced yet")).not.toBeInTheDocument();
  });

  it("says no dates are announced when the schedule is empty, and still offers a way to sell", async () => {
    getSchedule.mockResolvedValue({ today: TODAY, events: [] });
    render(await SchedulePage());

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: "No dates announced yet" })).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    // The note beside the list (its wording is the page's business) always leads to the sell form.
    const aside = screen.getByRole("complementary");
    expect(aside).toHaveAccessibleName();
    expect(within(aside).getByRole("link", { name: "Sell us your cards" })).toHaveAttribute("href", "/sell");
  });
});
