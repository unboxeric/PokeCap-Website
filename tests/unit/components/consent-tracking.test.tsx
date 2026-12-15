import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { stubResizeObserver } from "./helpers";

// Analytics is configured: a project token is set before anything is loaded (and removed after).
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN = "phc_test_token";
});
afterAll(() => {
  delete process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
});

// The real library would talk to the network. This stand-in records what the site asks of it.
const posthog = vi.hoisted(() => ({
  init: vi.fn(),
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  identify: vi.fn(),
}));
vi.mock("posthog-js", () => ({ default: posthog }));

import { PrivacyChoicesButton } from "@/components/consent/privacy-choices-button";
import { AnalyticsProvider } from "@/components/providers/analytics-provider";
import { CONSENT_STORAGE_KEY } from "@/lib/analytics/consent";
import { startAnalytics } from "@/lib/analytics/posthog-client";
import { track } from "@/lib/analytics/track";

beforeEach(() => {
  stubResizeObserver();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** Lets the "load the library, then apply the answer" steps finish. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

/*
 * One visit from start to finish. It is a single test on purpose: the
 * analytics loader keeps "has the library been loaded" for the life of the
 * page, exactly the thing being checked, so the steps must run in order.
 */
it("tracks nothing before 'Accept', starts only after it, and stops again after 'No thanks'", async () => {
  const user = userEvent.setup();

  // The page starts up (src/instrumentation-client.ts does this) on a first visit.
  startAnalytics();
  render(
    <AnalyticsProvider>
      <main>
        <button type="button" onClick={() => track("contact_submitted", { topic: "show" })}>
          Send message
        </button>
      </main>
      <PrivacyChoicesButton />
    </AnalyticsProvider>,
  );
  const sendMessage = screen.getByRole("button", { name: "Send message" });
  expect(screen.getByRole("region", { name: "Can we count your visit?" })).toBeInTheDocument();

  // 1. No answer yet: the library is not even loaded, and an event goes nowhere.
  await user.click(sendMessage);
  await settle();
  expect(posthog.init).not.toHaveBeenCalled();
  expect(posthog.capture).not.toHaveBeenCalled();
  expect(posthog.opt_in_capturing).not.toHaveBeenCalled();
  expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();

  // 2. "No thanks": still nothing is loaded or sent.
  await user.click(screen.getByRole("button", { name: "No thanks" }));
  await user.click(sendMessage);
  await settle();
  expect(posthog.init).not.toHaveBeenCalled();
  expect(posthog.capture).not.toHaveBeenCalled();

  // 3. Changed to "Accept": now, and only now, PostHog starts.
  await user.click(screen.getByRole("button", { name: "Privacy choices" }));
  await user.click(screen.getByRole("button", { name: "Accept" }));
  await waitFor(() => expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1));
  expect(posthog.init).toHaveBeenCalledTimes(1);
  const [token, options] = posthog.init.mock.calls[0];
  expect(token).toBe("phc_test_token");
  // Even after a yes it starts switched off inside the library, keeps no cookies and records no screens.
  expect(options).toMatchObject({
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true,
    persistence: "localStorage",
    disable_session_recording: true,
    person_profiles: "identified_only",
  });
  expect(posthog.capture).not.toHaveBeenCalled();

  await user.click(sendMessage);
  await waitFor(() => expect(posthog.capture).toHaveBeenCalledTimes(1));
  expect(posthog.capture).toHaveBeenCalledWith("contact_submitted", { topic: "show" });
  // Visitors have no accounts: nobody is ever identified.
  expect(posthog.identify).not.toHaveBeenCalled();

  // 4. Changed back to "No thanks": PostHog is told to stop, and later events go nowhere.
  await user.click(screen.getByRole("button", { name: "Privacy choices" }));
  await user.click(screen.getByRole("button", { name: "No thanks" }));
  await waitFor(() => expect(posthog.opt_out_capturing).toHaveBeenCalledTimes(1));
  await user.click(sendMessage);
  await settle();
  expect(posthog.capture).toHaveBeenCalledTimes(1);
  expect(posthog.init).toHaveBeenCalledTimes(1);
});
