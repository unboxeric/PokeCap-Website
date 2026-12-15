import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Demo mode: no PostHog project token. Made sure of before anything is loaded, whatever the machine has set.
vi.hoisted(() => {
  delete process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
});

const posthog = vi.hoisted(() => ({ init: vi.fn(), capture: vi.fn(), opt_in_capturing: vi.fn(), opt_out_capturing: vi.fn() }));
vi.mock("posthog-js", () => ({ default: posthog }));

import { PrivacyChoicesButton } from "@/components/consent/privacy-choices-button";
import { AnalyticsProvider } from "@/components/providers/analytics-provider";
import { CONSENT_STORAGE_KEY, saveConsent } from "@/lib/analytics/consent";
import { captureEvent, startAnalytics } from "@/lib/analytics/posthog-client";
import { track } from "@/lib/analytics/track";

describe("with analytics not configured", () => {
  it("shows the page and no banner, on a first visit", () => {
    render(
      <AnalyticsProvider>
        <main>
          <h1>Sell us your cards</h1>
        </main>
      </AnalyticsProvider>,
    );

    expect(screen.getByRole("heading", { name: "Sell us your cards" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Can we count your visit?" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Accept" })).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("has no 'Privacy choices' control, because there is no choice to make", () => {
    const { container } = render(<PrivacyChoicesButton />);
    expect(container).toBeEmptyDOMElement();
  });

  it("never loads or calls PostHog, even if a 'yes' is somehow stored", async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "granted");
    saveConsent("granted");

    startAnalytics();
    captureEvent("contact_submitted", { topic: "show" });
    track("sell_request_submitted", { cards: 3 });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(posthog.init).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(posthog.opt_in_capturing).not.toHaveBeenCalled();
  });
});
