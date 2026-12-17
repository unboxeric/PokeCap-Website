import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CreditsPage from "@/app/credits/page";
import { photos, videos, type VideoClip } from "@/data/media";

/** A clip made for this site carries the credit of the photo it was made from (see src/data/media.ts). */
function madeFromAPhoto(clip: VideoClip): boolean {
  return photos.some((item) => item.credit.sourceUrl === clip.credit.sourceUrl);
}

describe("/credits, nature photos and clips", () => {
  function sceneryList() {
    render(<CreditsPage />);
    const section = screen.getByRole("heading", { level: 2, name: "Nature photos and clips" }).closest("section");
    expect(section).not.toBeNull();
    return within(section as HTMLElement);
  }

  it("has clips made from our own photos to check (the waterfall clip today)", () => {
    expect(videos.filter(madeFromAPhoto).length).toBeGreaterThan(0);
  });

  it("credits a clip made from one of our photos to that photo, never to its photographer as a video", () => {
    const list = sceneryList();
    for (const clip of videos.filter(madeFromAPhoto)) {
      const { title, author, licence, sourceUrl } = clip.credit;
      // getByText matches the link's own words, without its hidden "(opens in a new tab)".
      const line = list.getByText(`${title}. Clip made for this site from the photo by ${author} (${licence})`);
      // The link goes to the photo the clip was made from.
      expect(line.closest("a")).toHaveAttribute("href", sourceUrl);
      expect(list.queryByText(`${title}. Video: ${author} (${licence})`)).toBeNull();
    }
  });

  it("credits real footage, if any is added, to whoever filmed it", () => {
    const list = sceneryList();
    for (const clip of videos.filter((item) => !madeFromAPhoto(item))) {
      const { title, author, licence } = clip.credit;
      expect(list.getByText(`${title}. Video: ${author} (${licence})`)).toBeInTheDocument();
    }
  });

  it("still credits every photo to its photographer", () => {
    const list = sceneryList();
    for (const item of photos) {
      const { title, author, licence } = item.credit;
      expect(list.getAllByText(`${title}. Photo: ${author} (${licence})`).length).toBeGreaterThan(0);
    }
  });

  it("does not say the photographers shared the clips made from their photos", () => {
    const list = sceneryList();
    const madeClips =
      videos.length === 1
        ? /^The nature photos are public domain or CC0, shared freely by the people below\. The short clip was made for this site from one of these photos\./
        : /^The nature photos are public domain or CC0, shared freely by the people below\. The short clips were made for this site from some of these photos\./;
    const intro = videos.every(madeFromAPhoto)
      ? madeClips
      : /^The nature photos and short clips are public domain or CC0/;
    expect(list.getByText(intro)).toBeInTheDocument();
  });
});

describe("the facts box on /about", () => {
  afterEach(() => {
    vi.doUnmock("@/config/site");
    vi.resetModules();
  });

  it("lists the ways we pay with the shared wording, with a capital to start", async () => {
    vi.resetModules();
    vi.doMock("@/config/site", async (importOriginal) => {
      const actual = await importOriginal<typeof import("@/config/site")>();
      const selling = { ...actual.siteConfig.selling, payoutMethods: ["Cash", "e-Transfer", "Trade"] };
      return { siteConfig: { ...actual.siteConfig, selling } };
    });
    const { AboutFacts } = await import("@/app/about/_parts/about-facts");
    render(<AboutFacts />);
    expect(screen.getByText("How we pay for cards").closest("div")).toHaveTextContent("Cash, e-Transfer or trade.");
  });
});
