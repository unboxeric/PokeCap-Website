import { render, screen, within } from "@testing-library/react";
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
import { productCreditText } from "@/components/cards/product-photo";
import { GuidePhoto } from "@/components/guides/figures/guide-photo";
import { GuideArt } from "@/components/guides/guide-art";
import { clueExample } from "@/content/guides/valuable-pokemon-cards";
import { guides } from "@/content/guides/registry";
import { STATIC_PAGES } from "@/content/site-map";
import { cardExamples } from "@/data/card-examples";
import { pagePhotos } from "@/data/media";
import { isCommonsCredit, sealedPhotos } from "@/data/product-examples";

/*
 * The pictures on the guide pages, checked the way a visitor or a screen
 * reader meets them:
 *  - a scenery photo with no words under it is not an empty "figure";
 *  - sealed product and graded slabs are real photos, never drawings
 *    (CLAUDE.md: a drawing is only for things no photo exists of);
 *  - the sealed photos keep their CC BY-SA credit line right under them;
 *  - no photo appears twice on the same page (the owner asked for no duplicates);
 *  - the hub's infographic lists its five steps in order, each linked to a
 *    guide, with its drawings hidden from screen readers.
 */

/** Every guide page, by its slug in src/content/guides/registry.ts. */
const GUIDE_PAGES: Record<string, ComponentType> = {
  "card-show-tips": CardShowTips,
  "graded-pokemon-cards": GradedCards,
  "identify-a-pokemon-card": IdentifyACard,
  "japanese-pokemon-cards": JapaneseCards,
  "old-pokemon-cards": OldCards,
  "sealed-pokemon-product": SealedProduct,
  "spot-a-fake-pokemon-card": SpotAFake,
  "store-and-ship-pokemon-cards": StoreAndShip,
  "valuable-pokemon-cards": ValuableCards,
  "where-to-sell-pokemon-cards": WhereToSell,
};

/** The guides hub and every guide, as [address, page]. */
const PAGES: [string, ComponentType][] = [
  ["/guides", GuidesHub],
  ...Object.entries(GUIDE_PAGES).map(([slug, Page]): [string, ComponentType] => [`/guides/${slug}`, Page]),
];

/** The file an <img> shows, read from next/image's "/_next/image?url=..." address. */
function imageFile(img: HTMLImageElement): string {
  const address = new URL(img.getAttribute("src") ?? "", "http://localhost");
  return address.searchParams.get("url") ?? address.pathname;
}

it("covers every guide in the registry", () => {
  expect(Object.keys(GUIDE_PAGES).sort()).toEqual(guides.map((entry) => entry.slug).sort());
});

describe("GuidePhoto", () => {
  const photo = pagePhotos["card-show-tips"]!;

  it("is a plain block, not an empty figure, when it has no caption", () => {
    const { container } = render(<GuidePhoto photo={photo} />);
    expect(screen.queryByRole("figure")).toBeNull();
    expect(container.querySelector("figure")).toBeNull();
    // The photo is still only atmosphere, hidden from screen readers.
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("is a figure with its caption when it has one", () => {
    render(<GuidePhoto photo={photo} caption="Morning light on the water." />);
    const caption = within(screen.getByRole("figure")).getByText("Morning light on the water.");
    expect(caption.tagName).toBe("FIGCAPTION");
  });
});

describe("GuideArt", () => {
  it("only takes single cards and supplies, so sealed product and slabs are never drawn", () => {
    const { container } = render(
      <GuideArt
        cards={[
          // @ts-expect-error sealed product has real photos (src/data/product-examples.ts), so it is never drawn here
          { name: "Booster pack", category: "sealed", element: "lightning" },
          { name: "Raw card", category: "singles", element: "water" },
        ]}
      />,
    );
    // TypeScript is what stops it (npm run typecheck); the drawing itself would still render.
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe.each(PAGES)("%s", (path, Page) => {
  it("has no figure without a caption", () => {
    const { container } = render(<Page />);
    for (const figure of container.querySelectorAll("figure")) {
      const caption = figure.querySelector(":scope > figcaption");
      expect(caption?.textContent?.trim(), figure.outerHTML.slice(0, 160)).toBeTruthy();
    }
  });

  it("draws no sealed product and no graded slab", () => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll('[data-category="sealed"], [data-category="graded"]')).toHaveLength(0);
  });

  it("shows no photo twice", () => {
    const { container } = render(<Page />);
    const files = [...container.querySelectorAll("img")].map(imageFile);
    // The hub shows a drawn infographic instead of a photo, so it has none.
    if (path === "/guides") expect(files).toEqual([]);
    else expect(files.length).toBeGreaterThan(0);
    expect(files.filter((file, index) => files.indexOf(file) !== index)).toEqual([]);
  });
});

describe("the guides hub's infographic", () => {
  it("lists the five steps in order, each linked to the guide that covers it", () => {
    render(<GuidesHub />);
    const section = screen.getByRole("region", { name: "Found some cards? The whole path on one page" });
    const steps = within(section).getAllByRole("listitem");
    expect(steps).toHaveLength(5);
    expect(steps.map((step) => within(step).getByRole("heading", { level: 3 }).textContent)).toEqual([
      "Step 1: Handle with care",
      "Step 2: Find the set and number",
      "Step 3: Check the condition",
      "Step 4: Sleeve, then toploader",
      "Step 5: Choose what comes next",
    ]);
    expect(
      steps.map((step) => {
        const link = within(step).getByRole("link");
        return [link.textContent, link.getAttribute("href")];
      }),
    ).toEqual([
      ["Found your old cards? Start here", "/guides/old-pokemon-cards"],
      ["Find a card's set and number", "/guides/identify-a-pokemon-card"],
      ["Card condition guide", "/condition-guide"],
      ["Store, pack and ship cards", "/guides/store-and-ship-pokemon-cards"],
      ["Where to sell Pokémon cards", "/guides/where-to-sell-pokemon-cards"],
    ]);
    // Every step leads to a page that exists (the sitemap lists them all).
    const known = new Set(STATIC_PAGES.map((page) => page.path));
    for (const step of steps) expect(known).toContain(within(step).getByRole("link").getAttribute("href"));
  });

  it("keeps its drawings away from screen readers", () => {
    render(<GuidesHub />);
    const section = screen.getByRole("region", { name: "Found some cards? The whole path on one page" });
    const drawings = section.querySelectorAll("svg");
    // One sketch per step at least, so this cannot pass by finding nothing.
    expect(drawings.length).toBeGreaterThanOrEqual(5);
    for (const svg of drawings) expect(svg.closest('[aria-hidden="true"]')).not.toBeNull();
    // With the hidden parts taken out, each step starts with its number once, in words.
    within(section)
      .getAllByRole("listitem")
      .forEach((step, index) => {
        const heard = step.cloneNode(true) as HTMLElement;
        for (const hidden of heard.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
        expect(heard.textContent).toMatch(new RegExp(`^Step ${index + 1}: `));
      });
  });
});

describe("the sealed product guide", () => {
  it("shows the real sealed photos under the table of kinds, with their credit line right under them", () => {
    render(<SealedProduct />);
    const section = screen.getByRole("region", { name: "The common kinds" });
    const table = within(section).getByRole("table");
    const photos = within(section).getByRole("list", { name: "Examples of sealed product" });
    expect(table.compareDocumentPosition(photos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(sealedPhotos.length).toBeGreaterThan(0);
    for (const example of sealedPhotos) {
      expect(within(photos).getByRole("img", { name: example.alt })).toBeInTheDocument();
    }

    // The CC BY-SA licence asks for the credit with the photos: same block, just after the list.
    for (const credit of sealedPhotos.map((example) => example.credit).filter(isCommonsCredit)) {
      const link = within(section).getByRole("link", { name: (name) => name.startsWith(productCreditText(credit)) });
      expect(link).toHaveAttribute("href", credit.sourceUrl);
      expect(photos.parentElement).toContainElement(link);
      expect(photos.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(within(section).getByText(/None of it is for sale here\./)).toBeInTheDocument();
  });
});

describe("the valuable cards guide", () => {
  it("shows its clue example card once, under the clues", () => {
    const { container } = render(<ValuableCards />);
    const card = cardExamples.find((example) => example.id === clueExample.cardId);
    expect(card).toBeDefined();
    const shown = [...container.querySelectorAll("img")].filter((img) => imageFile(img) === card?.src);
    expect(shown).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Clues printed on the card" })).toContainElement(shown[0]!);
  });
});
