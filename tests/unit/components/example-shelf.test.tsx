import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SellPage from "@/app/sell/page";
import { ExampleShelf } from "@/components/cards/example-shelf";
import { gradedPhotos, isCommonsCredit, sealedPhotos } from "@/data/product-examples";

// The sell form on /sell needs a server to send anything; these tests only look at the page.
vi.mock("@/lib/forms/actions", () => ({ submitSellRequest: vi.fn(), submitContact: vi.fn() }));
vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));

/** The one photo the sealed examples are cropped from (CC BY-SA, which asks for a visible credit). */
const sealedCredit = sealedPhotos.map((example) => example.credit).find(isCommonsCredit);

/** "/cards/x.webp" from a next/image address such as "/_next/image?url=%2Fcards%2Fx.webp&w=640&q=75". */
function fileOf(src: string | null): string {
  if (!src) return "";
  return new URL(src, "http://localhost").searchParams.get("url") ?? src;
}

describe("ExampleShelf", () => {
  it("shows every sealed photo, with the photographer's credit line right under them", () => {
    render(<ExampleShelf />);

    const sealed = screen.getByRole("list", { name: "Sealed product, for example" });
    for (const example of sealedPhotos) {
      expect(within(sealed).getByRole("img", { name: example.alt })).toBeInTheDocument();
    }
    expect(sealedCredit).toBeDefined();
    const credit = screen.getByRole("link", { name: /^Photo: Fernando Martello, CC BY-SA 4\.0 \(cropped\)/ });
    expect(credit).toHaveAttribute("href", sealedCredit?.sourceUrl);
    // The credit comes straight after the sealed photos, before the graded ones.
    const graded = screen.getByRole("list", { name: "Examples of graded cards" });
    expect(sealed.compareDocumentPosition(credit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(credit.compareDocumentPosition(graded) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows every graded photo the owner supplied, with no credit line of its own", () => {
    render(<ExampleShelf />);

    const graded = screen.getByRole("list", { name: "Examples of graded cards" });
    for (const example of gradedPhotos) {
      expect(within(graded).getByRole("img", { name: example.alt })).toBeInTheDocument();
    }
    expect(graded).not.toHaveTextContent(/Photo:/);
    expect(within(graded).queryByRole("link")).not.toBeInTheDocument();
  });

  it("says the photos are examples, not for sale and not priced", () => {
    render(<ExampleShelf />);
    expect(
      screen.getByText("Examples of what we buy. Nothing here is for sale, and none of it has a price."),
    ).toBeInTheDocument();
  });

  it("loads its photos lazily, since it sits low on the page", () => {
    const { container } = render(<ExampleShelf />);
    const images = [...container.querySelectorAll("img")];
    expect(images).toHaveLength(sealedPhotos.length + gradedPhotos.length);
    for (const image of images) expect(image).toHaveAttribute("loading", "lazy");
  });
});

describe("/sell, examples of what we buy", () => {
  it("shows the real sealed and graded photos under the heading, with the sealed photos' credit", () => {
    render(<SellPage />);

    const section = screen.getByRole("region", { name: "Examples of what we buy" });
    for (const example of [...sealedPhotos, ...gradedPhotos]) {
      expect(within(section).getByRole("img", { name: example.alt })).toBeInTheDocument();
    }
    expect(within(section).getByRole("link", { name: /^Photo: Fernando Martello/ })).toHaveAttribute(
      "href",
      sealedCredit?.sourceUrl,
    );
    expect(section).toHaveTextContent("Nothing here is for sale, and none of it has a price.");
  });

  it("shows no photo twice on the page", () => {
    const { container } = render(<SellPage />);

    const files = [...container.querySelectorAll("img")].map((image) => fileOf(image.getAttribute("src")));
    expect(files.length).toBeGreaterThan(sealedPhotos.length + gradedPhotos.length);
    expect(files.filter((file, index) => files.indexOf(file) !== index)).toEqual([]);
  });

  it("keeps one main heading, and no heading skips a level", () => {
    const { container } = render(<SellPage />);

    const levels = [...container.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((heading) =>
      Number(heading.tagName[1]),
    );
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    levels.forEach((level, index) => {
      if (index > 0) expect(level, `heading ${index + 1}`).toBeLessThanOrEqual(levels[index - 1]! + 1);
    });
  });
});
