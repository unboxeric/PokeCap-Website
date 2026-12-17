import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AboutHero } from "@/app/about/_parts/about-hero";
import { Logo } from "@/components/brand/logo";
import { SiteHeader } from "@/components/layout/site-header";

/*
 * Which pictures at the top of a page the browser fetches first. Only the
 * page's biggest picture (its largest paint) gets fetchpriority="high"; the
 * logo near the top loads straight away (loading="eager") but at normal
 * priority, so it never competes with that picture.
 */

// The header's navigation reads the address from the router, which only exists inside Next.js.
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
// Next.js turns an imported picture into { src, width, height }; outside Next.js the test supplies that.
vi.mock("../../../public/brand/pokecap-wordmark.webp", () => ({
  default: { src: "/brand/pokecap-wordmark.webp", width: 600, height: 200 },
}));

function wordmarkIn(container: HTMLElement) {
  return within(container).getByRole("img", { name: "PokeCap" });
}

describe("Logo", () => {
  it("waits until it is near the screen by default (footer, menu, Instagram panel)", () => {
    const img = wordmarkIn(render(<Logo />).container);
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).not.toHaveAttribute("fetchpriority");
  });

  it("with eager, loads straight away at normal priority", () => {
    const img = wordmarkIn(render(<Logo eager />).container);
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).not.toHaveAttribute("fetchpriority");
  });

  it("with priority, loads straight away at high priority", () => {
    const img = wordmarkIn(render(<Logo priority />).container);
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });
});

describe("the header logo", () => {
  it("loads straight away, but not at high priority (it is never a page's main picture)", () => {
    render(<SiteHeader />);
    const img = wordmarkIn(screen.getByRole("banner"));
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).not.toHaveAttribute("fetchpriority");
  });
});

describe("the About hero", () => {
  function renderHero() {
    return render(<AboutHero title="About us" lede="Five friends in Ottawa." breadcrumbs={null} />).container;
  }

  it("fetches its photo first, and its big logo straight away at normal priority", () => {
    const container = renderHero();

    const first = [...container.querySelectorAll("img")].filter((img) => img.getAttribute("fetchpriority") === "high");
    expect(first).toHaveLength(1);
    // The scenery photo, which is decoration (alt="").
    expect(first[0]).toHaveAttribute("alt", "");

    const logo = wordmarkIn(container);
    expect(logo).toHaveAttribute("loading", "eager");
    expect(logo).not.toHaveAttribute("fetchpriority");
  });

  it("asks phones for a photo one and a half screens wide, so a 3x phone gets the 1920 file, not the 2560 one", () => {
    const photo = [...renderHero().querySelectorAll("img")].find((img) => img.getAttribute("fetchpriority") === "high");
    expect(photo).toHaveAttribute("sizes", "(max-width: 1023px) 150vw, 100vw");
  });
});
