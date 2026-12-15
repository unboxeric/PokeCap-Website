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

// BUG: PrivacyChoicesButton is never rendered anywhere (site-footer.tsx has no such control), so a visitor cannot change their analytics answer although the banner says "Privacy choices at the bottom of the page".
it.fails("with analytics configured, the footer has the 'Privacy choices' control the banner promises", async () => {
  render(await SiteFooter());

  // The footer itself is there; only the control is missing.
  expect(screen.getByRole("contentinfo")).toHaveTextContent("PokeCap");
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).getByRole("button", { name: "Privacy choices" })).toBeInTheDocument();
});
