import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import type { ComponentType } from "react";
import { describe, expect, it } from "vitest";
import GuidesHub from "@/app/guides/page";
import CardShowTips from "@/app/guides/card-show-tips/page";
import GradedCards from "@/app/guides/graded-pokemon-cards/page";
import IdentifyACard from "@/app/guides/identify-a-pokemon-card/page";
import JapaneseCards from "@/app/guides/japanese-pokemon-cards/page";
import OldCards from "@/app/guides/old-pokemon-cards/page";
import SealedProduct from "@/app/guides/sealed-pokemon-product/page";
import SpotAFake from "@/app/guides/spot-a-fake-pokemon-card/page";
import StoreAndShip from "@/app/guides/store-and-ship-pokemon-cards/page";
import ValuableCards from "@/app/guides/valuable-pokemon-cards/page";
import WhereToSell from "@/app/guides/where-to-sell-pokemon-cards/page";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { FULL_WIDTH_PHOTO_SIZES, GuidePhoto, PagePhoto } from "@/components/guides/figures/guide-photo";
import { pagePhotos, photo as findPhoto } from "@/data/media";

/*
 * When the scenery photos and card rows load, and how big a file they ask for.
 *  - They load lazily by default, because most sit well down the page.
 *  - `priority` loads one straight away. It is only for the photo or card row
 *    that is the biggest thing on a page's first screen (/sell, /schedule,
 *    /contact and /faq); otherwise it shows up a second after the text.
 *  - `sizes` says how wide the photo is drawn. A photo across the whole page
 *    asks for a bigger file than one in a reading column; given the column's
 *    width it would be downloaded too small and look soft.
 */

/** The `sizes` of a photo in a reading column (GuidePhoto's default). */
const COLUMN_SIZES = "(min-width: 64rem) 48rem, 100vw";

/** The file an <img> shows, read from next/image's "/_next/image?url=..." address. */
function imageFile(img: HTMLImageElement): string {
  const address = new URL(img.getAttribute("src") ?? "", "http://localhost");
  return address.searchParams.get("url") ?? address.pathname;
}

/** The one <img> in a rendered GuidePhoto or PagePhoto. */
function onlyImage(container: HTMLElement): HTMLImageElement {
  const images = container.querySelectorAll("img");
  expect(images).toHaveLength(1);
  return images[0]!;
}

/** Lazy: the browser fetches it only when the reader scrolls near it. */
function expectLazy(img: HTMLImageElement) {
  expect(img).toHaveAttribute("loading", "lazy");
  expect(img).not.toHaveAttribute("fetchpriority");
}

/** Straight away, ahead of the other pictures on the page. */
function expectStraightAway(img: HTMLImageElement) {
  expect(img).not.toHaveAttribute("loading", "lazy");
  expect(img).toHaveAttribute("fetchpriority", "high");
}

describe("GuidePhoto", () => {
  const photo = pagePhotos.guides!;

  it("loads lazily, sized for a reading column, by default", () => {
    const img = onlyImage(render(<GuidePhoto photo={photo} />).container);
    expectLazy(img);
    expect(img).toHaveAttribute("sizes", COLUMN_SIZES);
  });

  it("loads straight away with priority", () => {
    expectStraightAway(onlyImage(render(<GuidePhoto photo={photo} priority />).container));
  });

  it("asks for a bigger file when it spans the page", () => {
    const img = onlyImage(render(<GuidePhoto photo={photo} sizes={FULL_WIDTH_PHOTO_SIZES} />).container);
    expect(img).toHaveAttribute("sizes", FULL_WIDTH_PHOTO_SIZES);
  });
});

describe("PagePhoto", () => {
  it("passes priority and sizes on to the page's photo", () => {
    const img = onlyImage(render(<PagePhoto page="sell" priority sizes={FULL_WIDTH_PHOTO_SIZES} />).container);
    expect(imageFile(img)).toBe(findPhoto(pagePhotos.sell!).src);
    expectStraightAway(img);
    expect(img).toHaveAttribute("sizes", FULL_WIDTH_PHOTO_SIZES);
  });

  it("loads lazily, sized for a reading column, when given neither", () => {
    const img = onlyImage(render(<PagePhoto page="faq" />).container);
    expectLazy(img);
    expect(img).toHaveAttribute("sizes", COLUMN_SIZES);
  });
});

describe("FULL_WIDTH_PHOTO_SIZES", () => {
  it("matches the width of the page (.shell in globals.css), so it is updated if the page gets wider", () => {
    const css = readFileSync(join(process.cwd(), "src", "app", "globals.css"), "utf8");
    const shell = /\.shell\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    // max-width: 76rem; padding-inline: clamp(1rem, 4vw, 2.5rem);
    const maxWidthRem = Number(/max-width:\s*([\d.]+)rem/.exec(shell)?.[1]);
    const padding = /padding-inline:\s*clamp\([\d.]+rem,\s*([\d.]+)vw,\s*([\d.]+)rem\)/.exec(shell);
    const paddingVw = Number(padding?.[1]);
    const paddingMaxRem = Number(padding?.[2]);
    expect(maxWidthRem).toBeGreaterThan(0);
    expect(paddingVw).toBeGreaterThan(0);
    expect(paddingMaxRem).toBeGreaterThan(0);

    // On a wide screen the page's width less its padding on both sides;
    // on a narrower one the screen less its padding, a share of the screen.
    expect(FULL_WIDTH_PHOTO_SIZES).toBe(
      `(min-width: ${maxWidthRem}rem) ${maxWidthRem - 2 * paddingMaxRem}rem, ${100 - 2 * paddingVw}vw`,
    );
  });
});

describe("GuideCardRow", () => {
  const ids = ["umbreon-vmax-evolving-skies", "dragonite-promo-wizards"];
  const row = { ids, label: "Examples", caption: "Examples of cards. They are not for sale here." };

  it("loads its card photos lazily by default", () => {
    const { container } = render(<GuideCardRow {...row} />);
    const images = [...container.querySelectorAll("img")];
    expect(images).toHaveLength(ids.length);
    for (const img of images) expect(img).toHaveAttribute("loading", "lazy");
  });

  it("loads them straight away with priority", () => {
    const { container } = render(<GuideCardRow {...row} priority />);
    const images = [...container.querySelectorAll("img")];
    expect(images).toHaveLength(ids.length);
    for (const img of images) expect(img).toHaveAttribute("loading", "eager");
  });
});

/**
 * The hub and every guide, as [key in pagePhotos, page, the photo's sizes].
 * The hub has no "On this page" column, so its photo spans the page.
 */
const PAGES: [string, ComponentType, string][] = [
  ["guides", GuidesHub, FULL_WIDTH_PHOTO_SIZES],
  ["card-show-tips", CardShowTips, COLUMN_SIZES],
  ["graded-pokemon-cards", GradedCards, COLUMN_SIZES],
  ["identify-a-pokemon-card", IdentifyACard, COLUMN_SIZES],
  ["japanese-pokemon-cards", JapaneseCards, COLUMN_SIZES],
  ["old-pokemon-cards", OldCards, COLUMN_SIZES],
  ["sealed-pokemon-product", SealedProduct, COLUMN_SIZES],
  ["spot-a-fake-pokemon-card", SpotAFake, COLUMN_SIZES],
  ["store-and-ship-pokemon-cards", StoreAndShip, COLUMN_SIZES],
  ["valuable-pokemon-cards", ValuableCards, COLUMN_SIZES],
  ["where-to-sell-pokemon-cards", WhereToSell, COLUMN_SIZES],
];

describe.each(PAGES)("the %s page's scenery photo", (key, Page, sizes) => {
  it("sits low on the page, so it loads lazily, sized for where it is drawn", () => {
    const { container } = render(<Page />);
    const file = findPhoto(pagePhotos[key]!).src;
    const shown = [...container.querySelectorAll("img")].filter((img) => imageFile(img) === file);
    expect(shown).toHaveLength(1);
    expectLazy(shown[0]!);
    expect(shown[0]).toHaveAttribute("sizes", sizes);
  });
});
