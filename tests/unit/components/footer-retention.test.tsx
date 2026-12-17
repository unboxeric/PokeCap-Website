import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// The footer's year is cached with a Next.js-only call; outside Next.js it only needs to do nothing.
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
// Next.js turns an imported picture into { src, width, height }; outside Next.js the test supplies that.
vi.mock("../../../public/brand/pokecap-wordmark.webp", () => ({
  default: { src: "/brand/pokecap-wordmark.webp", width: 600, height: 200 },
}));

/*
 * The keeping period comes from siteConfig.legal.submissionRetention, read
 * through `facts` (the same place /privacy reads it). Each test says what the
 * owner has put there.
 */
const retention = vi.hoisted(() => ({ period: null as string | null }));
vi.mock("@/content/facts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/content/facts")>();
  return {
    ...actual,
    facts: {
      ...actual.facts,
      get submissionRetention() {
        return retention.period;
      },
    },
  };
});

import { SiteFooter } from "@/components/layout/site-footer";

describe("the footer's line about how long what you send is kept", () => {
  it("uses the period from the config, word for word, and links to the details", async () => {
    retention.period = "12 months after our last email to you";
    render(await SiteFooter());

    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveTextContent(
      "We keep what you send us for 12 months after our last email to you. See the privacy policy.",
    );
    expect(within(footer).getByRole("link", { name: "privacy policy" })).toHaveAttribute("href", "/privacy#retention");
  });

  it("is left out while no period is set, rather than promising one", async () => {
    retention.period = null;
    render(await SiteFooter());

    const footer = screen.getByRole("contentinfo");
    expect(footer).not.toHaveTextContent("We keep what you send us");
    expect(footer).not.toHaveTextContent(/two years/i);
    expect(within(footer).queryByRole("link", { name: "privacy policy" })).not.toBeInTheDocument();
  });
});
