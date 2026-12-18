import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClosingBand } from "@/components/home/closing-band";
import { GoodToKnow } from "@/components/home/good-to-know";
import { HowItWorks } from "@/components/home/how-it-works";
import { InstagramPanel } from "@/components/home/instagram-panel";
import { NatureBand } from "@/components/home/nature-band";
import { NextShows } from "@/components/home/next-shows";
import { PayBand } from "@/components/home/pay-band";
import { WhatWeBuy } from "@/components/home/what-we-buy";
import { siteConfig } from "@/config/site";
import { sellingSteps } from "@/content/about";
import { allCardExamples, cardExamples } from "@/data/card-examples";
import { showcaseCards } from "@/data/showcase-cards";
import type { VendingEvent } from "@/lib/schedule/types";

// Next.js turns an imported picture into { src, width, height }; outside Next.js the test supplies that.
vi.mock("../../../public/brand/pokecap-wordmark.webp", () => ({
  default: { src: "/brand/pokecap-wordmark.webp", width: 600, height: 200 },
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

/** "/cards/x.webp" from a next/image address such as "/_next/image?url=%2Fcards%2Fx.webp&w=640&q=75". */
function fileOf(image: Element): string {
  const src = image.getAttribute("src") ?? "";
  return new URL(src, "http://localhost").searchParams.get("url") ?? src;
}

/** The card photos (files directly in public/cards, not the graded slabs) drawn inside an element, in order. */
function cardPhotos(element: Element): string[] {
  return [...element.querySelectorAll("img")].map(fileOf).filter((file) => /^\/cards\/[^/]+$/.test(file));
}

/** The cards in the hero's hand: src/app/page.tsx gives it the owner's five. */
const heroCards = cardExamples.map((card) => card.src);

/** The showcase singles that have a real photo. */
const showcasePhotos = showcaseCards.flatMap((card) => (card.category === "singles" && card.photo ? [card.photo] : []));

/** Every card photo the site lists: the example cards and the showcase photos. */
const everyCardPhoto = new Set([...allCardExamples.map((card) => card.src), ...showcasePhotos]);

/** A roomy screen with motion welcome, so "How selling works" pins its pile of card photos. */
function stubRoomyScreen() {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("min-width: 768px"),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

describe("Local, and in person (NatureBand)", () => {
  it("puts no words on or under its scenery photos: the words sit beside them", () => {
    const { container } = render(<NatureBand />);

    // A plain <div>, not a <figure>: a figure holding only hidden photos is an empty "figure" to a screen reader.
    expect(container.querySelector("figure")).toBeNull();
    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(2);
    const photos = images[0]!.closest("section > div > div");
    expect(photos).toContainElement(images[1]!);
    // No tag, caption or credit on the photos (they are credited on /credits only).
    expect(photos?.textContent?.trim()).toBe("");

    expect(screen.getByRole("heading", { level: 2, name: "Local, and in person" })).toBeInTheDocument();
    expect(
      screen.getByText(
        `We meet people across ${siteConfig.inPerson.meetupArea}, at card shows and at meetups we arrange.`,
      ),
    ).toBeInTheDocument();
  });
});

describe("Where PokeCap has a table", () => {
  /** A date far in the future, so the event is upcoming whenever the test runs. */
  const TODAY = "2031-03-10";
  const show: VendingEvent = {
    id: "e-1",
    title: "Ottawa Card Show",
    venue: "Nepean Sportsplex",
    city: "Ottawa",
    startsOn: "2031-03-22",
    endsOn: null,
    hours: "10am to 4pm",
    details: null,
    link: null,
  };

  // src/config/site.ts records card shows and meetups (inPerson); nothing there says markets.
  it("Good to know says card shows, and never markets", () => {
    render(<GoodToKnow />);

    const section = screen.getByRole("region", { name: "Good to know" });
    expect(section).toHaveTextContent(
      `${siteConfig.name} buys Pokémon cards and collections, and sets up a table at card shows.`,
    );
    expect(section).not.toHaveTextContent(/market/i);
  });

  it("Where to find us next calls the dates card shows, and never markets", () => {
    render(<NextShows events={[show]} today={TODAY} />);

    const section = screen.getByRole("region", { name: "Where to find us next" });
    expect(section).toHaveTextContent("The card shows where we have a table.");
    expect(section).not.toHaveTextContent(/market/i);
  });
});

describe("Card photos on the home page: varied, without repeats", () => {
  it("the We pay by band slides every card photo the site lists, in two rows of different cards", () => {
    const { container } = render(<PayBand />);

    const rows = [...container.querySelectorAll("ul")].map(cardPhotos);
    expect(rows).toHaveLength(2);
    const runs = rows.map((row) => {
      const run = [...new Set(row)];
      // A row is one run of different cards, laid out whole, end to end: never a card twice within a run.
      expect(row).toEqual(Array.from({ length: row.length / run.length }, () => run).flat());
      // Ten or more per run keeps a repeat off screen; with fewer, the same card can show twice at once.
      expect(run.length).toBeGreaterThanOrEqual(10);
      return run;
    });

    // The rows share no card, and between them every card photo is there.
    expect(runs[0].filter((file) => runs[1].includes(file))).toEqual([]);
    expect(new Set(runs.flat())).toEqual(everyCardPhoto);
  });

  it("the pile beside How selling works does not repeat the cards in the hero's hand", () => {
    stubRoomyScreen();
    const { container } = render(<HowItWorks />);

    const pile = cardPhotos(container);
    expect(pile).toHaveLength(sellingSteps.length);
    expect(pile.filter((file) => heroCards.includes(file))).toEqual([]);
  });

  it("the cards behind the Instagram panel are neither the hero's nor the selling pile's", () => {
    stubRoomyScreen();
    const pile = cardPhotos(render(<HowItWorks />).container);
    const tucked = cardPhotos(render(<InstagramPanel />).container);

    expect(tucked).toHaveLength(3);
    expect(new Set(tucked).size).toBe(3);
    expect(tucked.filter((file) => heroCards.includes(file) || pile.includes(file))).toEqual([]);
  });

  it("shows every showcase card photo up close, between What we buy and the closing band", () => {
    const pockets = cardPhotos(render(<WhatWeBuy />).container);
    const closing = cardPhotos(render(<ClosingBand />).container);

    expect(closing).toHaveLength(3);
    expect(new Set([...pockets, ...closing])).toEqual(new Set(showcasePhotos));
    // The first one (Starmie GX) used to be shown nowhere on the site.
    expect(closing).toContain(showcasePhotos[0]);
  });
});
