import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductCredits, ProductPhoto } from "@/components/cards/product-photo";
import { gradedPhotos, sealedPhotos, type ProductExample } from "@/data/product-examples";

describe("ProductPhoto", () => {
  it("shows a graded case photo the owner supplied with its title and no credit line", () => {
    const example = gradedPhotos[0]!;
    const { container } = render(<ProductPhoto example={example} />);
    expect(screen.getByRole("img", { name: example.alt })).toBeTruthy();
    expect(screen.getByText(example.title)).toBeTruthy();
    expect(container.textContent).not.toMatch(/Photo:/);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows a sealed product photo the owner supplied with its title and no credit line", () => {
    const example = sealedPhotos[0]!;
    const { container } = render(<ProductPhoto example={example} />);
    expect(screen.getByRole("img", { name: example.alt })).toBeTruthy();
    expect(screen.getByText(example.title)).toBeTruthy();
    expect(container.textContent).not.toMatch(/Photo:/);
  });

  it("keeps the visible credit line on a Commons photo", () => {
    const example: ProductExample = {
      ...sealedPhotos[0]!,
      credit: {
        kind: "commons",
        author: "Jane Doe",
        licence: "CC BY-SA 4.0",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Box.jpg",
        fileTitle: "Box.jpg",
        cropped: true,
      },
    };
    render(<ProductPhoto example={example} />);
    expect(screen.getByRole("link", { name: /Photo: Jane Doe, CC BY-SA 4.0 \(cropped\)/ })).toBeTruthy();
  });
});

describe("ProductCredits", () => {
  it("renders nothing for photos the owner supplied", () => {
    const { container } = render(<ProductCredits examples={gradedPhotos} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders nothing for the sealed photos, which the owner supplied too", () => {
    const { container } = render(<ProductCredits examples={sealedPhotos} />);
    expect(container.innerHTML).toBe("");
  });

  it("lists a cropped Commons photo once, however many examples come from it", () => {
    const credit = {
      kind: "commons",
      author: "Jane Doe",
      licence: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Shelf.jpg",
      fileTitle: "Shelf.jpg",
      cropped: true,
    } as const;
    const cropped = sealedPhotos.map((example) => ({ ...example, credit }));
    render(<ProductCredits examples={[...cropped, ...gradedPhotos]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});
