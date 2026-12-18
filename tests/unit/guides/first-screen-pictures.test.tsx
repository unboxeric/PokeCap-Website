import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ContactPage from "@/app/contact/page";
import FaqPage from "@/app/faq/page";
import SchedulePage from "@/app/schedule/page";
import SellPage from "@/app/sell/page";
import { FULL_WIDTH_PHOTO_SIZES } from "@/components/guides/figures/guide-photo";
import { pagePhotos, photo as findPhoto } from "@/data/media";

// The forms need a server to send anything, and the schedule needs its data; these tests only look at the pictures.
vi.mock("@/lib/forms/actions", () => ({ submitSellRequest: vi.fn(), submitContact: vi.fn() }));
vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));
const { getSchedule } = vi.hoisted(() => ({ getSchedule: vi.fn() }));
vi.mock("@/lib/schedule/queries", () => ({ getSchedule }));

/*
 * The biggest thing on the first screen of /sell, /schedule and /contact is
 * the scenery photo, and on /faq the row of card photos. They load straight
 * away (priority), so they do not show up a second after the text. Everything
 * further down stays lazy. The photos span the page, so they ask for a file
 * as wide as the page, not as wide as a reading column.
 */

/** The file an <img> shows, read from next/image's "/_next/image?url=..." address. */
function imageFile(img: HTMLImageElement): string {
  const address = new URL(img.getAttribute("src") ?? "", "http://localhost");
  return address.searchParams.get("url") ?? address.pathname;
}

/** The page's scenery photo (pagePhotos in src/data/media.ts), found by its file. */
function scenery(container: HTMLElement, page: string): HTMLImageElement {
  const file = findPhoto(pagePhotos[page]!).src;
  const shown = [...container.querySelectorAll("img")].filter((img) => imageFile(img) === file);
  expect(shown).toHaveLength(1);
  return shown[0]!;
}

async function renderPage(page: "sell" | "schedule" | "contact") {
  if (page === "schedule") {
    getSchedule.mockResolvedValue({ today: "2031-03-10", events: [] });
    return render(await SchedulePage());
  }
  return render(page === "sell" ? <SellPage /> : <ContactPage />);
}

describe.each(["sell", "schedule", "contact"] as const)("/%s", (page) => {
  it("loads its scenery photo straight away, as wide as the page", async () => {
    const { container } = await renderPage(page);
    const photo = scenery(container, page);
    expect(photo).not.toHaveAttribute("loading", "lazy");
    expect(photo).toHaveAttribute("fetchpriority", "high");
    expect(photo).toHaveAttribute("sizes", FULL_WIDTH_PHOTO_SIZES);
  });

  it("asks for no other picture first", async () => {
    const { container } = await renderPage(page);
    const first = [...container.querySelectorAll("img")].filter((img) => img.getAttribute("fetchpriority") === "high");
    expect(first).toEqual([scenery(container, page)]);
  });
});

describe("/faq", () => {
  it("loads the card row at the top straight away", () => {
    render(<FaqPage />);
    const row = screen.getByRole("list", { name: "Examples of cards people ask us about" });
    // alt="" (the button on each card names it), so these are found as <img>, not by role.
    const cards = [...row.querySelectorAll("img")];
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) expect(card).toHaveAttribute("loading", "eager");
  });

  it("keeps its scenery photo, further down, lazy", () => {
    const { container } = render(<FaqPage />);
    expect(scenery(container, "faq")).toHaveAttribute("loading", "lazy");
  });
});
