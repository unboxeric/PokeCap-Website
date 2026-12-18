import { render } from "@testing-library/react";
import type { ComponentType } from "react";
import { describe, expect, it } from "vitest";
import CreditsPage from "@/app/credits/page";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { pagePhotos, photo } from "@/data/media";

/*
 * The owner asked for a different scenery photo on every page. Each page's
 * photo is chosen in pagePhotos (src/data/media.ts) and shown with no text
 * under it; its credit is on /credits only. The guides hub (/guides) is the
 * one exception: it shows a drawn infographic instead of a photo.
 */

/** The file an <img> shows, read from next/image's "/_next/image?url=..." address. */
function imageFile(img: HTMLImageElement): string {
  const address = new URL(img.getAttribute("src") ?? "", "http://localhost");
  return address.searchParams.get("url") ?? address.pathname;
}

describe("pagePhotos", () => {
  it("gives each page a photo of its own: no photo is on two pages", () => {
    const ids = Object.values(pagePhotos);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it("only names photos that are in the media list", () => {
    for (const [page, id] of Object.entries(pagePhotos)) expect(() => photo(id), page).not.toThrow();
  });
});

describe.each<[string, ComponentType]>([
  ["privacy", PrivacyPage],
  ["terms", TermsPage],
  ["credits", CreditsPage],
])("/%s", (page, Page) => {
  it("shows its own scenery photo once, hidden from screen readers, with no text under it", () => {
    expect(pagePhotos[page], `pagePhotos has no photo for "${page}"`).toBeDefined();
    const { container } = render(<Page />);
    const shown = [...container.querySelectorAll("img")].filter(
      (img) => imageFile(img) === photo(pagePhotos[page]).src,
    );
    expect(shown).toHaveLength(1);
    expect(shown[0]).toHaveAttribute("alt", "");
    // A bare photo, not a figure: there is no caption to go with it.
    expect(shown[0].closest("figure")).toBeNull();
  });
});
