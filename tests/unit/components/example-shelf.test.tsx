import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SellPage from "@/app/sell/page";
import { ExampleShelf } from "@/components/cards/example-shelf";
import { gradedPhotos, sealedPhotos } from "@/data/product-examples";

// The sell form on /sell needs a server to send anything; these tests only look at the page.
vi.mock("@/lib/forms/actions", () => ({ submitSellRequest: vi.fn(), submitContact: vi.fn() }));
vi.mock("@/lib/analytics/track", () => ({ track: vi.fn() }));

/** "/cards/x.webp" from a next/image address such as "/_next/image?url=%2Fcards%2Fx.webp&w=640&q=75". */
function fileOf(src: string | null): string {
  if (!src) return "";
  return new URL(src, "http://localhost").searchParams.get("url") ?? src;
}

describe("ExampleShelf", () => {
  it("shows every sealed photo the owner supplied, titled, with no credit line", () => {
    const { container } = render(<ExampleShelf />);

    const sealed = screen.getByRole("list", { name: "Sealed product, for example" });
    for (const example of sealedPhotos) {
      expect(within(sealed).getByRole("img", { name: example.alt })).toBeInTheDocument();
      expect(within(sealed).getByText(example.title)).toBeInTheDocument();
    }
    expect(container).not.toHaveTextContent(/Photo:/);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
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
  it("shows the real sealed and graded photos under the heading, with no credit line", () => {
    render(<SellPage />);

    const section = screen.getByRole("region", { name: "Examples of what we buy" });
    for (const example of [...sealedPhotos, ...gradedPhotos]) {
      expect(within(section).getByRole("img", { name: example.alt })).toBeInTheDocument();
    }
    expect(section).not.toHaveTextContent(/Photo:/);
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
