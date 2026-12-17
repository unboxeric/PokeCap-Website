import { afterEach, describe, expect, it, vi } from "vitest";
import { payoutList } from "@/content/facts";
import { blocksToPlainText, lineToPlainText, type ContentSection } from "@/content/rich-text";

/**
 * The ways PokeCap pays are listed on /faq, /terms, /sell and /about. They
 * all go through payoutList, so they read the same way everywhere:
 * "cash, e-Transfer or trade", never "Cash, e-Transfer or Trade" in the middle
 * of a sentence, and never "e-transfer".
 */

describe("payoutList", () => {
  it("lowers plain words for the middle of a sentence and keeps e-Transfer's spelling", () => {
    expect(payoutList(["Cash", "e-Transfer", "Trade"])).toBe("cash, e-Transfer or trade");
  });

  it("leaves brand names with a capital inside them as they are", () => {
    expect(payoutList(["PayPal", "Store credit"])).toBe("PayPal or store credit");
    expect(payoutList(["Interac e-Transfer"])).toBe("Interac e-Transfer");
  });

  it("handles a single way to be paid", () => {
    expect(payoutList(["Cash"])).toBe("cash");
  });
});

/** The FAQ and the terms as they read with these payout methods under `selling` in the config. */
async function pagesWith(payoutMethods: string[] | null) {
  vi.resetModules();
  vi.doMock("@/config/site", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/config/site")>();
    return { siteConfig: { ...actual.siteConfig, selling: { ...actual.siteConfig.selling, payoutMethods } } };
  });
  const { faqGroups } = await import("@/content/faq");
  const { termsSections } = await import("@/content/terms");
  const paid = faqGroups.flatMap((group) => group.items).find((item) => item.id === "paid");
  if (!paid) throw new Error('No FAQ item "paid"');
  const offers = termsSections.find((section) => section.id === "offers");
  if (!offers) throw new Error('No terms section "offers"');
  return {
    faqAnswer: blocksToPlainText(paid.answer),
    /** Each paragraph and list item of the terms' "offers" section, as plain text. */
    termsLines: offerLines(offers),
    allText: [
      ...faqGroups.flatMap((group) => group.items.map((item) => blocksToPlainText(item.answer))),
      ...termsSections.map((section) => blocksToPlainText(section.blocks)),
    ].join(" "),
  };
}

function offerLines(section: ContentSection): string[] {
  return section.blocks.flatMap((block) => (block.type === "list" ? block.items : [block.line])).map(lineToPlainText);
}

afterEach(() => {
  vi.doUnmock("@/config/site");
  vi.resetModules();
});

describe("the pages that name the ways we pay", () => {
  it("use the shared wording on the questions page and in the terms", async () => {
    const { faqAnswer, termsLines, allText } = await pagesWith(["Cash", "e-Transfer", "Trade"]);
    expect(faqAnswer).toContain("We pay by cash, e-Transfer or trade.");
    expect(termsLines).toContain("We pay by cash, e-Transfer or trade, whichever you and we agree on.");
    expect(allText).not.toContain("e-transfer");
    expect(allText).not.toMatch(/pay by Cash|or Trade\b/);
  });

  it("promise nothing while the owner has not confirmed any way to pay", async () => {
    const { faqAnswer, termsLines } = await pagesWith(null);
    expect(faqAnswer).not.toContain("We pay by");
    expect(faqAnswer).toContain("How you are paid is agreed with you as part of the offer");
    expect(termsLines).toContain("How you are paid is agreed with you at the same time as the offer.");
  });
});
