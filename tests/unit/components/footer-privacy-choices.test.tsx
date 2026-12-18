import { render, screen, within } from "@testing-library/react";
import { afterAll, expect, it, vi } from "vitest";

// Analytics is configured: a project token is set before anything is loaded (and removed after).
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN = "phc_test_token";
});
afterAll(() => {
  delete process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
});
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
// Next.js turns an imported picture into { src, width, height }; outside Next.js the test supplies that.
vi.mock("../../../public/brand/pokecap-wordmark.webp", () => ({
  default: { src: "/brand/pokecap-wordmark.webp", width: 600, height: 200 },
}));

import { SiteFooter } from "@/components/layout/site-footer";

it("with analytics configured, the footer has the 'Privacy choices' control the banner promises", async () => {
  render(await SiteFooter());

  // The footer is there, and so is the control that reopens the banner.
  expect(screen.getByRole("contentinfo")).toHaveTextContent("PokeCap");
  const footer = screen.getByRole("contentinfo");
  const control = within(footer).getByRole("button", { name: "Privacy choices" });
  expect(control).toHaveAttribute("type", "button");
  // A 44px tall target, in the bottom row next to "Photo credits".
  expect(control).toHaveClass("min-h-11");
  expect(control.parentElement).toContainElement(within(footer).getByRole("link", { name: "Photo credits" }));
});
