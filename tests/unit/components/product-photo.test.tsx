import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductCredits, ProductPhoto } from "@/components/cards/product-photo";
import { gradedPhotos, sealedPhotos } from "@/data/product-examples";

describe("ProductPhoto", () => {
  it("shows a graded case photo the owner supplied with its title and no credit line", () => {
    const example = gradedPhotos[0]!;
    const { container } = render(<ProductPhoto example={example} />);
    expect(screen.getByRole("img", { name: example.alt })).toBeTruthy();
    expect(screen.getByText(example.title)).toBeTruthy();
    expect(container.textContent).not.toMatch(/Photo:/);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keeps the visible credit line on a Commons photo", () => {
    const example = sealedPhotos[0]!;
    render(<ProductPhoto example={example} />);
    expect(screen.getByRole("link", { name: /Photo: Fernando Martello, CC BY-SA 4.0 \(cropped\)/ })).toBeTruthy();
  });
});

describe("ProductCredits", () => {
  it("renders nothing for photos the owner supplied", () => {
    const { container } = render(<ProductCredits examples={gradedPhotos} />);
    expect(container.innerHTML).toBe("");
  });

  it("lists a cropped Commons photo once, however many examples come from it", () => {
    render(<ProductCredits examples={[...sealedPhotos, ...gradedPhotos]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});
