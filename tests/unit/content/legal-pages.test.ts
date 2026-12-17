import { afterEach, describe, expect, it, vi } from "vitest";
import { facts } from "@/content/facts";
import { dataProcessors, privacyDetailSections, privacyIntroSections } from "@/content/privacy";
import { blocksToPlainText, isLink, type ContentSection } from "@/content/rich-text";
import { termsSections } from "@/content/terms";
import { isCommonsCredit, productExamples } from "@/data/product-examples";
import { buildOwnerNotice } from "@/lib/notify/owner-notice";

/**
 * The privacy policy and the terms, checked against the config and against
 * what the code really does, so the legal pages never promise something the
 * site does not do (or show a to-do note for a decision the owner already made).
 */

function section(sections: readonly ContentSection[], id: string): ContentSection {
  const found = sections.find((entry) => entry.id === id);
  if (!found) throw new Error(`No section "${id}"`);
  return found;
}

const privacySections = [...privacyIntroSections, ...privacyDetailSections];

/** Every link in some sections, as [text, href]. */
function linksIn(sections: readonly ContentSection[]): [string, string][] {
  return sections
    .flatMap((entry) => entry.blocks)
    .flatMap((block) => (block.type === "list" ? block.items : [block.line]))
    .flatMap((line) => line.filter(isLink).map((span): [string, string] => [span.text, span.href]));
}

/** Both legal pages as they read with these `legal` values in the config. */
async function legalPagesWith(legal: { businessAddress?: string | null; governingLaw?: string | null }) {
  vi.resetModules();
  vi.doMock("@/config/site", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/config/site")>();
    return { siteConfig: { ...actual.siteConfig, legal: { ...actual.siteConfig.legal, ...legal } } };
  });
  const privacy = await import("@/content/privacy");
  const terms = await import("@/content/terms");
  return { privacy: [...privacy.privacyIntroSections, ...privacy.privacyDetailSections], terms: terms.termsSections };
}

afterEach(() => {
  vi.doUnmock("@/config/site");
  vi.resetModules();
});

describe("the business address", () => {
  it("is left out of both pages, with no to-do note, while the owner keeps it off the site", async () => {
    const pages = await legalPagesWith({ businessAddress: null });
    for (const part of [section(pages.privacy, "who"), section(pages.terms, "about")]) {
      expect(part.blocks.filter((block) => block.type === "pending")).toEqual([]);
      expect(blocksToPlainText(part.blocks)).not.toMatch(/postal address/i);
    }
  });

  it("is shown on both pages once the owner fills it in", async () => {
    const pages = await legalPagesWith({ businessAddress: "PO Box 1, Ottawa ON" });
    for (const part of [section(pages.privacy, "who"), section(pages.terms, "about")]) {
      expect(blocksToPlainText(part.blocks)).toContain("Our postal address is PO Box 1, Ottawa ON.");
    }
  });
});

describe("the terms", () => {
  it("name the governing law in a sentence that reads properly", async () => {
    const pages = await legalPagesWith({ governingLaw: "the laws of the Province of Ontario" });
    const law = blocksToPlainText(section(pages.terms, "law").blocks);
    expect(law.startsWith("These terms are governed by the laws of the Province of Ontario.")).toBe(true);
    expect(law).not.toMatch(/law of the laws/);
  });

  it('get the governing law from the config as a phrase that follows "governed by"', () => {
    // src/config/site.ts: legal.governingLaw starts with "the laws of ...", or is null while undecided.
    if (facts.governingLaw !== null) expect(facts.governingLaw).toMatch(/^the laws? of /);
    const law = blocksToPlainText(section(termsSections, "law").blocks);
    expect(law).not.toMatch(/law of the laws?/);
  });

  it("describe the product photos the way src/data/product-examples.ts records them", () => {
    const trademarks = blocksToPlainText(section(termsSections, "trademarks").blocks);

    // Sealed product: Wikimedia Commons photos, each credited with its licence.
    const sealed = productExamples.filter((example) => example.kind === "sealed");
    expect(sealed.length).toBeGreaterThan(0);
    for (const example of sealed) {
      expect(isCommonsCredit(example.credit), example.id).toBe(true);
      if (isCommonsCredit(example.credit)) {
        expect(example.credit.sourceUrl.startsWith("https://commons.wikimedia.org/"), example.id).toBe(true);
      }
    }
    expect(trademarks).toContain("Photographs of sealed products come from Wikimedia Commons");

    // Graded cards: the owner's own photos, with no licence to name.
    const graded = productExamples.filter((example) => example.kind === "graded");
    expect(graded.length).toBeGreaterThan(0);
    for (const example of graded) expect(example.credit.kind, example.id).toBe("owner");
    expect(trademarks).toContain(`Photographs of graded cards were supplied by ${facts.name}.`);
    expect(trademarks).not.toMatch(/graded cards come from people who share them/);
  });

  it("send readers to the photo credits page for the credits, not to /about", () => {
    const links = linksIn([section(termsSections, "trademarks")]);
    expect(links).toContainEqual(["photo credits page", "/credits"]);
    expect(links.map(([, href]) => href)).not.toContain("/about");
  });

  it("do not say whose items the example photos show", () => {
    expect(blocksToPlainText(section(termsSections, "the-site").blocks)).not.toMatch(/other people's items/);
  });
});

describe("the privacy policy", () => {
  it("describes the owner's notice email as it is really built: no message, no card details", () => {
    const notice = buildOwnerNotice({
      form: "contact",
      id: null,
      name: "Misty",
      email: "misty@example.com",
      siteUrl: "https://pokecap.ca",
    });
    const labelled = notice.text
      .split("\n")
      .filter((line) => /^[A-Z][a-z]+: /.test(line))
      .map((line) => line.split(":")[0]);
    // If a message or other field is ever added to the notice, the Resend entry below must change too.
    expect(labelled).toEqual(["Form", "Name", "Email"]);
    expect(notice.text).toContain("https://pokecap.ca/admin/messages");

    const resend = dataProcessors.find((processor) => processor.name === "Resend");
    expect(resend?.receives).toContain("your name, your email address and a link to your submission");
    expect(resend?.receives).toContain("Your message and the details of your cards are not in it.");

    const emailing = blocksToPlainText(section(privacySections, "what-we-collect").blocks);
    expect(emailing).toContain("a short notice with your name and email address is also emailed");
    expect(emailing).not.toMatch(/a copy of each form/);
  });

  it("gives the same, honest lifetime for the rate-limiting counts in both places", () => {
    const upstash = dataProcessors.find((processor) => processor.name === "Upstash");
    const retention = blocksToPlainText(section(privacySections, "retention").blocks);
    for (const text of [upstash?.receives ?? "", retention]) {
      expect(text).toContain("within about twenty minutes");
      expect(text).not.toMatch(/ten minutes/);
      expect(text).toMatch(/server restarts/);
    }
  });

  it("lists the video pause choice among what the site keeps in your browser", () => {
    const cookies = blocksToPlainText(section(privacySections, "cookies").blocks);
    expect(cookies).toContain("Your pause or play choice for the background videos");
    expect(cookies).toContain("session storage");
  });
});
