import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ConditionGuidePage from "@/app/condition-guide/page";
import { beforeYouBuy } from "@/content/buy";
import { faqGroups } from "@/content/faq";
import { sections as oldCardsSections } from "@/content/guides/old-pokemon-cards";
import { guide, guidePath } from "@/content/guides/registry";
import { isLink, lineToPlainText, type Block, type Line } from "@/content/rich-text";

/*
 * The newer guides (graded, sealed, fakes) are linked from the older pages
 * wherever those pages talk about the same thing, so readers (and search
 * engines) find them from more than the guides hub.
 */

const GRADED = guidePath("graded-pokemon-cards");
const SEALED = guidePath("sealed-pokemon-product");
const FAKES = guidePath("spot-a-fake-pokemon-card");

/** Every line of text in some blocks: each paragraph, and each item of a list. */
function linesOf(blocks: readonly Block[]): Line[] {
  return blocks.flatMap((block) => (block.type === "list" ? [...block.items] : [block.line]));
}

/** The addresses a line links to. */
function hrefsOf(line: Line): string[] {
  return line.filter(isLink).map((span) => span.href);
}

describe("the condition guide", () => {
  it("links its graded slabs section to the graded cards guide", () => {
    render(<ConditionGuidePage />);
    const section = screen.getByRole("region", { name: "How graded slabs differ" });
    expect(within(section).getByRole("link", { name: guide("graded-pokemon-cards").heading })).toHaveAttribute(
      "href",
      GRADED,
    );
  });

  it("links its sealed product section to the sealed product guide", () => {
    render(<ConditionGuidePage />);
    const section = screen.getByRole("region", { name: "Sealed product" });
    expect(within(section).getByRole("link", { name: "sealed Pokémon product" })).toHaveAttribute("href", SEALED);
  });

  it("offers the graded cards guide under Keep reading", () => {
    render(<ConditionGuidePage />);
    const related = screen.getByRole("navigation", { name: "Keep reading" });
    expect(within(related).getByRole("link", { name: guide("graded-pokemon-cards").heading })).toHaveAttribute(
      "href",
      GRADED,
    );
  });
});

describe("the content pages", () => {
  it("answers 'Do you buy graded cards?' with the graded cards guide, and still the condition guide", () => {
    const answer = faqGroups.flatMap((group) => group.items).find((item) => item.id === "graded-cards");
    expect(answer).toBeDefined();
    const hrefs = linesOf(answer?.answer ?? []).flatMap(hrefsOf);
    expect(hrefs).toContain(GRADED);
    expect(hrefs).toContain("/condition-guide#graded");
  });

  it("points the /buy advice about counterfeits to the guide on spotting a fake", () => {
    const counterfeits = beforeYouBuy.find((line) => lineToPlainText(line).includes("Counterfeit cards exist"));
    expect(counterfeits).toBeDefined();
    expect(hrefsOf(counterfeits ?? [])).toEqual([FAKES]);
  });

  it("points the old-cards guide's advice on sealed items to the sealed product guide", () => {
    const lines = linesOf(oldCardsSections.flatMap((section) => section.blocks));
    const sealedAdvice = lines.find((line) =>
      lineToPlainText(line).startsWith("Do not open anything that is still sealed"),
    );
    expect(sealedAdvice).toBeDefined();
    expect(hrefsOf(sealedAdvice ?? [])).toEqual([SEALED]);
  });
});
