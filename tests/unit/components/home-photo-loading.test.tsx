import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CARD_IMAGE_SIZES } from "@/components/cards/card-art";
import { CardFan } from "@/components/home/card-fan";
import { CardsWeLove } from "@/components/home/cards-we-love";
import { ClosingBand } from "@/components/home/closing-band";
import { FAN_MAX_CARDS } from "@/components/home/fan-layout";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { InstagramPanel } from "@/components/home/instagram-panel";
import { NatureBand } from "@/components/home/nature-band";
import { PayBand } from "@/components/home/pay-band";
import { WhatWeBuy } from "@/components/home/what-we-buy";
import { WhatWeLookAt } from "@/components/home/what-we-look-at";
import { cardExamples } from "@/data/card-examples";

/*
 * How the photos on the home page load.
 *  - The hand of cards in the hero is on the first screen, so every card in it
 *    loads straight away. A turned card at the side can be the largest thing
 *    painted on a wide screen, so it must not wait for the page to lay out.
 *  - A photo drawn in more than one place (a card in the hero and in the
 *    "We pay by" band, a sealed box in a "What we buy" pocket and on the shelf
 *    below it) asks for the same file each time, so it is downloaded once.
 */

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

describe("the hand of cards in the hero (CardFan)", () => {
  it("loads every card straight away, since the whole hand is on the first screen", () => {
    const images = [...render(<CardFan cards={cardExamples} />).container.querySelectorAll("img")];

    expect(images).toHaveLength(Math.min(cardExamples.length, FAN_MAX_CARDS));
    for (const image of images) expect(image).toHaveAttribute("loading", "eager");
  });

  it("fetches the first card (in the middle, on top) first, and only that one at high priority", () => {
    const images = [...render(<CardFan cards={cardExamples} />).container.querySelectorAll("img")];

    const first = images.filter((image) => image.getAttribute("fetchpriority") === "high");
    expect(first.map(fileOf)).toEqual([cardExamples[0]!.src]);
  });
});

describe("photos drawn in more than one place on the home page", () => {
  /** Every <img> in the home page's sections that draw pictures, in page order (src/app/page.tsx). */
  function homePageImages(): HTMLImageElement[] {
    stubRoomyScreen();
    const sections = [
      <Hero key="hero" cards={cardExamples} events={[]} today="2031-03-10" />,
      <HowItWorks key="how" />,
      <CardsWeLove key="love" />,
      <PayBand key="pay" />,
      <WhatWeBuy key="buy" />,
      <WhatWeLookAt key="look" />,
      <NatureBand key="nature" />,
      <ClosingBand key="closing" />,
      <InstagramPanel key="instagram" />,
    ];
    return sections.flatMap((section) => [...render(section).container.querySelectorAll("img")]);
  }

  it("asks for each file the same way everywhere, so the browser downloads it once", () => {
    const asks = new Map<string, Set<string>>();
    const places = new Map<string, number>();
    for (const image of homePageImages()) {
      const file = fileOf(image);
      // The browser picks a file from srcset using sizes: the same pair means the same file.
      const ask = `sizes="${image.getAttribute("sizes")}" srcset="${image.getAttribute("srcset")}"`;
      asks.set(file, (asks.get(file) ?? new Set()).add(ask));
      places.set(file, (places.get(file) ?? 0) + 1);
    }

    // Many photos really are drawn twice: the hero's cards slide by again behind "We pay by",
    // and the photos in the "What we buy" pockets are on the shelf below them too.
    expect([...places.values()].filter((count) => count > 1).length).toBeGreaterThanOrEqual(10);
    const askedTwoWays = [...asks].filter(([, ways]) => ways.size > 1).map(([file, ways]) => ({ file, ways: [...ways] }));
    expect(askedTwoWays).toEqual([]);
  });

  it("asks for every card photo at the shared card size (CARD_IMAGE_SIZES)", () => {
    const cards = homePageImages().filter((image) => /^\/cards\/[^/]+$/.test(fileOf(image)));

    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) expect(card, fileOf(card)).toHaveAttribute("sizes", CARD_IMAGE_SIZES);
  });
});
